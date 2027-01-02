import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fc from 'fast-check'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AuthContext } from '@/features/auth/authContext'
import type { AuthContextValue } from '@/features/auth/authContext'
import type { AuthStatus, AuthUser } from '@/features/auth/auth.types'
import type { TutorDetailDTO } from '@/features/tutors/tutors.types'

import { TutorProfilePage, TutorProfileView } from './TutorProfilePage'

/**
 * **Feature: tutor-marketplace, Property 10: Tutor profile page renders all public profile fields**
 * **Validates: Requirements 10.1, 10.3**
 *
 * The properties render `TutorProfileView` — the markup the page puts on screen
 * once the profile has loaded — so a hundred runs cost a hundred small renders
 * instead of a hundred fetches. Everything that *is* about the fetch (loading,
 * 404, retry) is covered by the integration tests against `TutorProfilePage`
 * further down.
 */

const TUTOR_ID = '11111111-1111-4111-8111-111111111111'

const SIGNED_IN_USER: AuthUser = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Grace Hopper',
  email: 'grace@example.com',
  role: 'CLIENT',
  image: null,
  createdAt: '2026-09-01T00:00:00.000Z',
}

/** A complete profile, for the tests that need one specific shape. */
const TUTOR: TutorDetailDTO = {
  // Nobody has checked this tutor's documents, so no badge. Most profiles are
  // in this state and the page must be indistinguishable either way.
  verificationStatus: 'UNVERIFIED' as const,
  id: TUTOR_ID,
  displayName: 'Ada Lovelace',
  headline: 'Mathematics tutor for university students',
  bio: 'I have taught calculus for twelve years.',
  profilePhotoUrl: 'https://example.com/ada.jpg',
  teachingMode: 'BOTH',
  location: 'Addis Ababa',
  hourlyRate: 30,
  hourlyRateCurrency: 'ETB',
  studentLevels: ['High School', 'University'],
  languages: ['English', 'Amharic'],
  availability: 'Weekday evenings',
  experience: 'Twelve years in secondary and university maths.',
  education: 'MSc Mathematics',
  createdAt: '2024-01-01T00:00:00.000Z',
  subjects: [
    { id: 's1', name: 'Mathematics', slug: 'mathematics', category: 'Mathematics' },
    { id: 's2', name: 'Physics', slug: 'physics', category: 'Science' },
  ],
}

// ---------------------------------------------------------------------------
// Stubs
// ---------------------------------------------------------------------------

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const ok = (data: unknown) => jsonResponse({ success: true, data })
const fail = (code: string, message: string, status: number) =>
  jsonResponse({ success: false, error: { code, message } }, status)

/** What `GET /api/tutors/:id` should answer with on the next call. */
type Reply =
  | { kind: 'ok'; tutor: TutorDetailDTO }
  | { kind: 'error'; code: string; message: string; status: number }
  | { kind: 'pending' }

/** One test's worth of stub state, closed over so a late call cannot leak. */
interface Stub {
  replies: Reply[]
  calls: string[]
  /** Full paths including the query string, for assertions about parameters. */
  queries: string[]
  mock: ReturnType<typeof vi.fn>
}

let stub: Stub

/** Queues the answers for the next profile fetches, the last one repeating. */
function replyWith(...next: Reply[]) {
  stub.replies = next
}

function tutorReply(tutor: TutorDetailDTO | null): Reply {
  return tutor
    ? { kind: 'ok', tutor }
    : { kind: 'error', code: 'NOT_FOUND', message: 'Tutor not found.', status: 404 }
}

beforeEach(() => {
  const state: Stub = { replies: [], calls: [], queries: [], mock: vi.fn() }

  state.mock.mockImplementation(async (input: RequestInfo | URL) => {
    const url = new URL(String(input), 'http://localhost')
    state.calls.push(url.pathname)
    state.queries.push(`${url.pathname}${url.search}`)

    /*
     * Two endpoints are stubbed: the profile itself, and the market lookup that
     * decides which of the tutor's two prices is shown. Everything else is a test
     * bug, and naming it beats a silent default that would hide a wrong request.
     *
     * The market resolves immediately so the profile render is not racing it —
     * every assertion below is about the page, and the market's own behaviour is
     * covered by market.test.ts.
     */
    if (url.pathname === '/api/onboarding/market') {
      return Response.json({
        success: true,
        data: { market: 'ETB', country: 'ET', detected: true },
      })
    }

    if (!url.pathname.startsWith('/api/tutors/')) {
      throw new Error(`unexpected request: ${url.pathname}`)
    }

    const reply = state.replies.length > 1 ? state.replies.shift()! : state.replies[0]
    if (!reply || reply.kind === 'pending') return new Promise<Response>(() => {})

    return reply.kind === 'ok' ? ok(reply.tutor) : fail(reply.code, reply.message, reply.status)
  })

  stub = state
  vi.stubGlobal('fetch', state.mock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

/** A fixed session, so a test is not paying for `/api/auth/me` on every render. */
function authValue(status: AuthStatus): AuthContextValue {
  return {
    status,
    user: status === 'authenticated' ? SIGNED_IN_USER : null,
    providers: [],
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
  }
}

/** Stands in for `/login`, surfacing the redirect target the page handed over. */
function LoginProbe() {
  const from = (useLocation().state as { from?: string } | null)?.from ?? '(none)'
  return <p>login-from:{from}</p>
}

/** Stands in for `/request-tutor`, surfacing the query it was opened with. */
function RequestProbe() {
  return <p>request-search:{useLocation().search}</p>
}

/** Wraps `ui` in the session and the routes it links to. */
function withProviders(ui: React.ReactElement, status: AuthStatus, id = TUTOR_ID) {
  return (
    <AuthContext.Provider value={authValue(status)}>
      <MemoryRouter initialEntries={[`/tutors/${id}`]}>
        <Routes>
          <Route path="/tutors/:id" element={ui} />
          <Route path="/login" element={<LoginProbe />} />
          <Route path="/request-tutor" element={<RequestProbe />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  )
}

/** Renders the profile markup and returns queries scoped to it. */
function renderView(
  tutor: TutorDetailDTO,
  { status = 'authenticated' }: { status?: AuthStatus } = {},
) {
  const { container } = render(withProviders(<TutorProfileView tutor={tutor} />, status))
  return { container, text: container.textContent ?? '', ...within(container) }
}

type ViewQueries = ReturnType<typeof renderView>

/**
 * DOM-level lookups, deliberately not `getByRole`.
 *
 * The generators below draw headlines, subject names and student levels from
 * one pool of words, so any two of them can come out identical. A bare
 * `getByText(headline)` would then find the subject chip as well and fail on a
 * page that had rendered everything correctly — checking each value inside the
 * section that owns it is both stricter and immune to that.
 *
 * They also avoid the accessibility tree, which a role query rebuilds on every
 * call. That is the difference between a property that runs in seconds and one
 * that takes half a minute. The role-based reading of this markup — named
 * lists, one h1, no skipped heading levels — is checked in the accessibility
 * tests below, once, rather than a hundred times.
 */
function sectionText(view: ViewQueries, heading: string): string {
  /*
   * Each section walks forward to the next `<h2>` rather than climbing to a wrapper.
   *
   * These sections used to be `<Card>`s — a heading inside a header inside a card —
   * so climbing two parents found the content. They are now a heading and its prose
   * with nothing between them, which is the simplification the redesign was for: no
   * border, no nested box, six fields no longer reading as six cards.
   *
   * Walking forward is what fits that shape, and it is also more honest about what is
   * being asserted: "this text is between this heading and the next one", which is
   * what a section means. Climbing parents would silently keep working for a layout
   * that had reintroduced a wrapper, and quietly measure the wrong thing.
   *
   * The last section runs to the end of the container, so `Availability` — which is
   * the final one — is not cut short by the sidebar following it.
   */
  const headings = Array.from(view.container.querySelectorAll('h2'))

  for (const title of headings) {
    if (title.textContent !== heading) continue

    const parts: string[] = []
    let node = title.nextElementSibling

    while (node && node.tagName !== 'H2') {
      parts.push(node.textContent ?? '')
      node = node.nextElementSibling
    }

    return parts.join(' ')
  }

  throw new Error(`no section titled "${heading}"`)
}

/**
 * The text of every list the page labels `label`, joined.
 *
 * Returns all of them, not the first, because subjects now appear twice by design:
 * a summary of tags in the header so a visitor can see what this tutor covers before
 * reading anything, and the full list in the main column. A helper returning only the
 * first match would let a regression delete the main section entirely and the tests
 * would keep passing off the header tags — which is exactly the duplication making the
 * helper's blind spot dangerous.
 */
function listText(view: ViewQueries, label: string): string {
  const lists = view.container.querySelectorAll(`ul[aria-label="${label}"]`)
  if (lists.length === 0) throw new Error(`no list labelled "${label}"`)
  return Array.from(lists)
    .map((list) => list.textContent ?? '')
    .join(' ')
}

/** The page's only level-one heading: the tutor's name. */
function nameHeading(view: ViewQueries): HTMLElement {
  const heading = view.container.querySelector('h1')
  if (!heading) throw new Error('the page has no h1')
  return heading
}

/**
 * The headline, which sits under the name.
 *
 * Found by walking forward from the `h1` rather than by taking its immediate next
 * sibling. The name and the verification badge now share a row — the badge has to sit
 * beside the name, not above the headline — so the headline is two siblings down. A
 * next-sibling lookup silently returns the badge, or nothing, and quietly stops
 * testing the headline at all.
 *
 * Collected until the next element that is not a paragraph, which is the boundary of
 * this one: the fact list and the subject tags that follow are separate elements and
 * must not be folded in, or `toContain` would pass on the wrong text.
 */
function headlineOf(view: ViewQueries): string {
  // Up to the name-and-badge row, then down to the first paragraph — which is the
  // headline. The two steps cannot be merged: the row is a sibling of the `h1`, not
  // a child, so a single forward walk from the `h1` passes over it entirely.
  const row = nameHeading(view).parentElement
  const parts: string[] = []

  let node: Element | null = row?.nextElementSibling ?? null
  while (node && node.tagName === 'P') {
    parts.push(node.textContent ?? '')
    node = node.nextElementSibling
  }

  return parts.join(' ')
}

/**
 * How this tutor teaches, as the header words it.
 *
 * Read from the `sr-only` label rather than by matching the rendered words, because
 * the fact line renders as a middot-separated sentence with no visible label:
 *
 *     · Teaches online · Addis Ababa · English
 *
 * which reads correctly and carries no "Teaching mode:" text to match on. Each fact
 * carries its label visually hidden, so the mode is addressable without inventing a
 * visible heading for one word in a list of four.
 */
function teachingModeOf(view: ViewQueries): string | null {
  for (const label of view.container.querySelectorAll('.sr-only')) {
    if (label.textContent !== 'Teaching mode: ') continue

    // The label sits inside the same element as the value.
    return label.parentElement?.textContent?.replace('Teaching mode: ', '') ?? null
  }

  throw new Error('the header has no teaching mode fact')
}

/** Renders the page at `/tutors/:id`, so the fetch and its states are real. */
function renderPage({ status = 'authenticated', id = TUTOR_ID }: { status?: AuthStatus; id?: string } = {}) {
  return render(withProviders(<TutorProfilePage />, status, id))
}

/** The page's own content, once the profile has loaded, without the site chrome. */
async function renderLoadedPage() {
  renderPage()
  await screen.findByRole('heading', { level: 1 })
  return within(screen.getByRole('main'))
}

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

/**
 * Words a real profile is made of.
 *
 * The property asserts on rendered text, so a generator full of digits and
 * punctuation would make the "no fabricated metrics" property fail for reasons
 * that have nothing to do with the page: a headline reading "5 stars" would
 * trip a stars pattern whether or not the page had invented anything.
 */
const WORDS = [
  'mathematics',
  'algebra',
  'physics',
  'chemistry',
  'biology',
  'english',
  'programming',
  'mentoring',
  'exam',
  'revision',
  'patience',
  'practice',
  'confidence',
  'curriculum',
  'homework',
  'university',
  'school',
  'online',
  'Addis',
  'Ababa',
  'Amharic',
] as const

/** One to `maxLength` words, e.g. a name, a headline or a sentence. */
const words = (minLength: number, maxLength: number) =>
  fc.array(fc.constantFrom(...WORDS), { minLength, maxLength }).map((parts) => parts.join(' '))

/** A list of distinct labels, so no two rendered chips share a value. */
const uniqueWords = (minLength: number, maxLength: number) =>
  fc.uniqueArray(words(1, 3), { minLength, maxLength, selector: (value) => value })

/**
 * An approved tutor profile, in the shape the detail endpoint really sends.
 *
 * `bio`, `subjects` and `studentLevels` are non-empty because the property
 * claims the page shows the full bio, every subject and every level, which is
 * only a statement about profiles that have them. The empty cases have their
 * own tests below.
 */
const tutorProfileArbitrary: fc.Arbitrary<TutorDetailDTO> = fc.record({
  id: fc.uuid(),
  // Weighted towards UNVERIFIED because that is the overwhelming majority of
  // profiles, and the property claims things about a page that must render the
  // same way with or without a badge.
  verificationStatus: fc.constantFrom(
    'UNVERIFIED' as const,
    'UNVERIFIED' as const,
    'UNVERIFIED' as const,
    'DOCUMENTS_REQUESTED' as const,
    'DOCUMENTS_RECEIVED' as const,
    'NEEDS_MORE_INFORMATION' as const,
    'VERIFIED' as const,
  ),
  displayName: words(1, 3),
  headline: words(2, 5),
  bio: words(3, 12),
  profilePhotoUrl: fc.option(fc.webUrl(), { nil: null }),
  teachingMode: fc.constantFrom('ONLINE', 'IN_PERSON', 'BOTH'),
  location: fc.option(words(1, 2), { nil: null }),
  hourlyRate: fc.option(fc.integer({ min: 0, max: 500 }).map((value) => value / 100), { nil: null }),
  hourlyRateCurrency: fc.constant('ETB' as const),
  studentLevels: uniqueWords(1, 3),
  languages: uniqueWords(1, 3),
  availability: fc.option(words(2, 5), { nil: null }),
  experience: fc.option(words(2, 6), { nil: null }),
  education: fc.option(words(2, 6), { nil: null }),
  createdAt: fc.constant(new Date('2024-01-01T00:00:00.000Z').toISOString()),
  subjects: fc.uniqueArray(
    fc.record({
      id: fc.uuid(),
      name: words(1, 2),
      slug: fc.stringMatching(/^[a-z0-9-]{1,30}$/),
      category: fc.constantFrom('Science', 'Mathematics', 'Languages', 'Technology'),
    }),
    { minLength: 1, maxLength: 4, selector: (subject) => subject.name },
  ),
})

/** How a teaching mode is worded on screen, mirroring the page's own labels. */
const MODE_LABELS = {
  ONLINE: 'Online',
  IN_PERSON: 'In person',
  BOTH: 'Online & in person',
} as const

/**
 * The page href for a tutor, built the way the page builds it.
 *
 * A UUID is unchanged by `encodeURIComponent`, so this reads as the plain
 * `/request-tutor?tutorId=<id>` of Requirement 10.3 without repeating the
 * page's own encoding decision in a second, driftable place.
 */
const requestHref = (id: string) => `/request-tutor?tutorId=${encodeURIComponent(id)}`

/**
 * Strings Requirement 10.4 forbids on a profile: reviews, star ratings,
 * tutoring-hours counts, satisfaction scores. The API has no model behind any of
 * them, so showing one would be inventing a number.
 */
const FABRICATED_METRIC_PATTERNS: readonly RegExp[] = [
  /\d(\.\d)?\s*★/u,
  /★\s*\d/u,
  /\bstars?\b/iu,
  /\brated?\s*(by|out of)\b/iu,
  /\b\d[\d,]*\+?\s*hours?\b/iu,
  /\b\d+\s*%\s*(satisfaction|happy|rated|positive)/iu,
  /\b\d[\d,]*\+?\s*(lessons?|sessions?|classes?|students?|learners?)\s*(taught|completed|helped)?/iu,
  /\b\d[\d,]*\+?\s*reviews?\b/iu,
  /\b\d+\s*(\/\s*5)\b/u,
]

// ---------------------------------------------------------------------------
// The redesign: hierarchy, and what the page must never claim
// ---------------------------------------------------------------------------

describe('the redesigned profile', () => {
  it('leads with the name, the headline, and the request action', () => {
    const view = renderView(TUTOR)

    // The hero block, in reading order: the name is the h1, and the one action a
    // visitor came for is on screen without scrolling.
    expect(nameHeading(view)).toBeInTheDocument()
    expect(headlineOf(view)).toContain(TUTOR.headline)
    expect(view.getAllByRole('link', { name: /request/i }).length).toBeGreaterThan(0)

    // The price is deliberately *not* in the hero. It qualifies the decision, and
    // the decision is made at the end — the panel carries it, beside the button.
    expect(view.container.querySelector('header')?.textContent).not.toContain('ETB')
  })

  it('shows no "View subjects" link, because the subjects are right there', () => {
    const view = renderView(TUTOR)

    // Removed deliberately. It pointed at an anchor roughly two hundred pixels
    // below, so it was a link whose destination was already on screen — a worse
    // experience than the tags themselves, which now carry the same information.
    expect(view.text).not.toMatch(/view subjects/i)
    expect(view.container.querySelector('a[href="#subjects"]')).toBeNull()
  })

  it('states the price in the request panel, with nothing to change it', () => {
    const view = renderView(TUTOR)

    /*
     * The price sits in the panel, beside the button that commits to a lesson, and
     * nowhere else on the page. It is the only place a number appears, so a visitor
     * reads one rate rather than reconciling two.
     *
     * There is no control of any kind. The market is decided by the server from the
     * visitor's country; there was a "Prices shown for Ethiopia  Change" selector
     * here, and `\bchange\b` appearing anywhere is the regression to catch.
     */
    const panel = view.container.querySelector('aside')
    expect(panel?.textContent).toContain('30 ETB')
    expect(panel?.textContent).toContain('/ hour')

    // Not in the header.
    const header = view.container.querySelector('header')
    expect(header?.textContent).not.toContain('ETB')

    expect(view.text).not.toMatch(/\bchange\b/i)
    expect(view.text).not.toMatch(/prices shown in/i)
  })

  it('offers one request action in the panel and one in the header', () => {
    const view = renderView(TUTOR)

    /*
     * Two, and worded differently on purpose: the hero says what it does to *this*
     * tutor, the panel says what it starts. Two links with identical names are two
     * indistinguishable links to a screen-reader user, and this page is read aloud
     * more often than it is clicked.
     */
    expect(view.getByRole('link', { name: /request this tutor/i })).toBeInTheDocument()
    expect(view.getByRole('link', { name: /request a lesson/i })).toBeInTheDocument()
  })

  it('makes only the claims the tutor-review system can support', () => {
    /*
     * The important test on this page.
     *
     * Nothing is claimed unless the database can produce it: no ratings, no review
     * counts, no hours taught, no response time, no student count, no testimonials.
     * The page was checked against a list of the shapes such claims take, so a
     * future "1,200 lessons taught" would fail here rather than ship.
     */
    const { text } = renderView(TUTOR)

    const claims = [
      /\b\d[\d,]*\.?\d*\s*\/?\s*5\b/u,
      /\b\d[\d,]*\+?\s*(reviews?|ratings?|testimonials?)\b/iu,
      /\b\d[\d,]*\+?\s*(lessons?|sessions?|classes?|students?|learners?|families)\b/iu,
      /\b\d+\s*%\s*(satisfaction|happy|rated|positive|success)/iu,
      /\breplies?\s+(in|within|usually)/iu,
      /\b(usually|typically)\s+replies\b/iu,
      /\btrusted\s+by\b/iu,
      /\btop\s+(rated|tutor|choice)\b/iu,
      /\bcertified\b/iu,
    ]

    for (const claim of claims) {
      expect(text).not.toMatch(claim)
    }
  })

  it('says what is actually true about the price', () => {
    const view = renderView(TUTOR)

    // The one reassurance about money on the page, and it is checkable: the tutor
    // sets their own rate and the platform does not convert between markets.
    expect(view.text).toMatch(/never convert/i)
    expect(view.text).toMatch(/no payment is taken now/i)
  })
})

// ---------------------------------------------------------------------------
// Tedor Verified — only where it has been earned
// ---------------------------------------------------------------------------

describe('Tedor Verified', () => {
  const badge = (view: ViewQueries) => view.queryByText(/tedor verified/i)

  it('is shown when an administrator verified the tutor\'s documents', () => {
    expect(badge(renderView({ ...TUTOR, verificationStatus: 'VERIFIED' }))).not.toBeNull()
  })

  it.each([
    'UNVERIFIED',
    'DOCUMENTS_REQUESTED',
    'DOCUMENTS_RECEIVED',
    'NEEDS_MORE_INFORMATION',
  ] as const)('is not shown while verification is %s', (status) => {
    expect(badge(renderView({ ...TUTOR, verificationStatus: status }))).toBeNull()
  })

  it('is not shown on the default fixture, which nobody has verified', () => {
    // Guards the fixture itself: if this ever starts passing because the badge
    // became unconditional, the test above it stops meaning anything.
    expect(badge(renderView(TUTOR))).toBeNull()
  })

  it('sits beside the name rather than replacing it', () => {
    const view = renderView({ ...TUTOR, verificationStatus: 'VERIFIED' })

    // The name is still the h1 and still comes first in reading order. A badge that
    // outranked the name would be a claim about the platform competing with the
    // thing the page is for.
    expect(nameHeading(view)).toHaveTextContent(TUTOR.displayName)
    expect(badge(view)?.textContent).toBe('Tedor Verified')
  })
})

// ---------------------------------------------------------------------------
// Property 10
// ---------------------------------------------------------------------------

describe('Property 10: TutorProfilePage renders all public profile fields', () => {
  it('shows the name, headline, full bio, every subject, every level and the mode', () => {
    fc.assert(
      fc.property(tutorProfileArbitrary, (tutor) => {
        // A hundred renders inside one test, so `screen` would still be holding
        // the previous iteration. The queries here are scoped to the container
        // this render just made.
        cleanup()

        const view = renderView(tutor)

        expect(nameHeading(view)).toHaveTextContent(tutor.displayName)
        expect(headlineOf(view)).toContain(tutor.headline)
        expect(sectionText(view, 'About')).toContain(tutor.bio)

        const subjects = listText(view, 'Subjects')
        for (const subject of tutor.subjects) {
          expect(subjects).toContain(subject.name)
        }

        const levels = listText(view, 'Student levels')
        for (const level of tutor.studentLevels) {
          expect(levels).toContain(level)
        }

        expect(teachingModeOf(view)).toBe(MODE_LABELS[tutor.teachingMode])
      }),
      { numRuns: 100 },
    )
  })

  it('links "Request This Tutor" to this tutor\'s request form', () => {
    fc.assert(
      fc.property(tutorProfileArbitrary, (tutor) => {
        cleanup()
        const view = renderView(tutor)

        expect(view.getByRole('link', { name: /request this tutor/i })).toHaveAttribute(
          'href',
          requestHref(tutor.id),
        )
      }),
      { numRuns: 100 },
    )
  })

  it('never renders a fabricated review, rating or hours count', () => {
    fc.assert(
      fc.property(tutorProfileArbitrary, (tutor) => {
        cleanup()
        const view = renderView(tutor)

        for (const pattern of FABRICATED_METRIC_PATTERNS) {
          expect(view.text).not.toMatch(pattern)
        }
      }),
      { numRuns: 100 },
    )
  })
})

// ---------------------------------------------------------------------------
// Requirement 10.1 — the fields
// ---------------------------------------------------------------------------

describe('profile content (Requirement 10.1)', () => {
  it('shows location, rate, languages and availability when the tutor set them', () => {
    const view = renderView(TUTOR)

    expect(view.getByText('Addis Ababa')).toBeInTheDocument()

    /*
     * The price, as the brief asks for it: "30 ETB / hour".
     *
     * Asserted on the amount and the unit separately because they are two elements —
     * the size of the number is part of the design, and a single text node could not
     * carry it. `getAllByText` rather than `getByText` because the rate renders twice,
     * in the header and in the request panel, and both are the point.
     */
    expect(view.getByText('30 ETB')).toBeInTheDocument()
    expect(view.getByText('/ hour')).toBeInTheDocument()

    expect(view.getByRole('list', { name: 'Languages' })).toHaveTextContent('Amharic')
    expect(view.getByText('Weekday evenings')).toBeInTheDocument()
    expect(view.getByText('MSc Mathematics')).toBeInTheDocument()
    expect(view.getByText('Twelve years in secondary and university maths.')).toBeInTheDocument()
  })

  it('omits location and rate entirely when they are null', () => {
    const view = renderView({ ...TUTOR, location: null, hourlyRate: null })

    expect(view.queryByText('/ hour')).toBeNull()
    expect(view.queryByText('Location')).toBeNull()
  })

  it('shows one price, labelled with the market it is in', () => {
    // The profile used to carry a second row, "also teaches for international
    // students", with the tutor's other price in it. On a detail page that reads
    // as informative, and it is — but it invites the question "which of these two do
    // I pay?", which a learner cannot answer and should not have to.
    const view = renderView(TUTOR)

    /*
     * Exactly one price on the page, in the request panel.
     *
     * `getByText` rather than `getAllByText` for this one, deliberately: it throws on
     * a second match, which is the assertion that matters. The price used to appear
     * in the header as well, under a divider, so the same tutor read "598.36 ETB /
     * hour" twice on one screen — and every one of those tests was written with
     * `getAllByText` and a `toHaveLength(2)`, which described the duplication as
     * though it were the design.
     */
    expect(view.getByText('30 ETB')).toBeInTheDocument()
    expect(view.getByText('/ hour')).toBeInTheDocument()

    // And nothing anywhere offers the other market's figure.
    expect(view.container.textContent).not.toMatch(/also teaches|per hour in/i)
  })

  it('renders a zero rate rather than hiding it', () => {
    // The API rejects a zero rate, so this cannot come from the server. Kept
    // because a truthiness check on a price is the kind of thing that looks like
    // cleanup and quietly starts hiding numbers.
    expect(renderView({ ...TUTOR, hourlyRate: 0 }).getByText('0 ETB')).toBeInTheDocument()
  })

  it('says so plainly when the tutor left a section empty, instead of hiding it', () => {
    const view = renderView({
      ...TUTOR,
      bio: null,
      experience: null,
      education: null,
      availability: null,
      languages: [],
      subjects: [],
      studentLevels: [],
    })

    expect(view.getByText('This tutor has not added a bio yet.')).toBeInTheDocument()
    expect(view.getByText('This tutor has not listed their education yet.')).toBeInTheDocument()
    expect(view.getByText('No student levels listed yet.')).toBeInTheDocument()
    // An empty section keeps its heading: dropping it would leave a visitor
    // wondering whether the page had failed to load that part.
    expect(view.getByRole('heading', { name: 'About' })).toBeInTheDocument()
  })

  it('asks the API for exactly this tutor', async () => {
    replyWith(tutorReply(TUTOR))
    await renderLoadedPage()

    /*
      Exactly one profile request, for this tutor, and no market on it. The server
      resolves the market from who is asking, so the page asks for the tutor and
      nothing else.
    */
    expect(stub.queries.filter((path) => path.startsWith('/api/tutors/'))).toEqual([
      `/api/tutors/${TUTOR_ID}`,
    ])
  })
})

// ---------------------------------------------------------------------------
// Requirement 10.2 — 404
// ---------------------------------------------------------------------------

describe('missing or unapproved tutor (Requirement 10.2)', () => {
  it('renders the 404 page when the tutor does not exist', async () => {
    replyWith(tutorReply(null))
    renderPage()

    expect(
      await screen.findByRole('heading', { level: 1, name: /page not found/i }),
    ).toBeInTheDocument()
    expect(screen.getByText('404')).toBeInTheDocument()
  })

  it('renders the 404 page for a profile that exists but is not approved', async () => {
    // The API answers both cases with the same NOT_FOUND, on purpose: telling a
    // stranger that an id exists but is pending would leak that a tutor has
    // applied without being approved.
    replyWith({ kind: 'error', code: 'NOT_FOUND', message: 'Tutor not found.', status: 404 })
    renderPage()

    expect(
      await screen.findByRole('heading', { level: 1, name: /page not found/i }),
    ).toBeInTheDocument()
  })

  it('does not render the profile or its call to action', async () => {
    replyWith(tutorReply(null))
    renderPage()

    await screen.findByRole('heading', { level: 1, name: /page not found/i })
    expect(screen.queryByRole('link', { name: /request this tutor/i })).toBeNull()
  })

  it('shows an error with a retry when the profile fails for another reason', async () => {
    replyWith({ kind: 'error', code: 'SERVER_ERROR', message: 'Something went wrong.', status: 500 })
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    // A 404 page for a server hiccup would tell the visitor the tutor does not
    // exist, which is a different and much more alarming claim.
    expect(screen.queryByRole('heading', { name: /page not found/i })).toBeNull()
  })

  it('retries the request when the visitor asks it to', async () => {
    replyWith({ kind: 'error', code: 'SERVER_ERROR', message: 'Broken.', status: 500 }, tutorReply(TUTOR))
    renderPage()

    await screen.findByRole('alert')
    await userEvent.click(screen.getByRole('button', { name: /try again/i }))

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Ada Lovelace')

    // Two attempts at the profile. The registry is not re-fetched on a retry: it did
    // not fail, and it is not what decided the price.
    expect(stub.calls.filter((path) => path.startsWith('/api/tutors/'))).toHaveLength(2)
  })

  it('shows a loading state while the request is in flight', () => {
    replyWith({ kind: 'pending' })
    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent(/loading tutor profile/i)
  })
})

// ---------------------------------------------------------------------------
// Requirement 10.5 — accessibility
// ---------------------------------------------------------------------------

describe('accessibility (Requirement 10.5)', () => {
  it('has exactly one h1 and never skips a heading level', () => {
    const view = renderView(TUTOR)

    const levels = view.getAllByRole('heading').map((heading) => Number(heading.tagName.slice(1)))

    expect(levels.filter((level) => level === 1)).toHaveLength(1)
    expect(levels[0]).toBe(1)
    // A jump from h2 straight to h4 leaves a screen-reader user with no idea
    // they have left a section.
    for (let i = 1; i < levels.length; i += 1) {
      expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1)
    }
  })

  it('exposes the subjects, levels and languages as named lists', () => {
    // The properties above find these lists by their `aria-label`; this is
    // where that label is checked the way assistive technology reads it.
    const view = renderView(TUTOR)

    // Subjects appear twice — a header summary and the full section — so this asserts
    // both carry them rather than that one of them does. Student levels and
    // languages appear once each and are checked as before.
    const subjectLists = view.getAllByRole('list', { name: 'Subjects' })
    expect(subjectLists).toHaveLength(2)
    for (const list of subjectLists) {
      expect(list).toHaveTextContent('Mathematics')
    }
    expect(view.getByRole('list', { name: 'Student levels' })).toHaveTextContent('University')
    expect(view.getByRole('list', { name: 'Languages' })).toHaveTextContent('Amharic')
  })

  it('names the profile photo after the tutor it belongs to', () => {
    expect(
      renderView(TUTOR).getByRole('img', { name: 'Ada Lovelace profile photo' }),
    ).toBeInTheDocument()
  })

  it('shows a placeholder, not a broken image, when there is no photo', () => {
    const view = renderView({ ...TUTOR, profilePhotoUrl: null })

    // The real failure mode: an <img> with a missing src renders the browser's
    // own broken-image glyph.
    expect(view.queryByRole('img', { name: 'Ada Lovelace profile photo' })).toBeNull()
    expect(
      view.getByRole('img', { name: 'Ada Lovelace profile photo placeholder' }),
    ).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Requirements 12.1–12.3 — public page, gated call to action
// ---------------------------------------------------------------------------

describe('requesting a tutor (Requirements 12.1, 12.2, 12.3)', () => {
  const target = requestHref(TUTOR_ID)

  it('reads the whole profile without an account', async () => {
    replyWith(tutorReply(TUTOR))
    renderPage({ status: 'anonymous' })

    // Requirement 12.1: browsing is not gated. A visitor has to be able to
    // decide whether they want this tutor before deciding to sign up.
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Ada Lovelace')
    expect(screen.getByText('I have taught calculus for twelve years.')).toBeInTheDocument()
  })

  it('sends a signed-out visitor to login carrying the tutor they were reading', async () => {
    replyWith(tutorReply(TUTOR))
    renderPage({ status: 'anonymous' })

    const cta = await screen.findByRole('link', { name: /request this tutor/i })
    expect(cta).toHaveAttribute('href', '/login')

    await userEvent.click(cta)

    // The destination travels in the router state, which is what RequireAuth
    // and LoginPage already read — so there is no second convention to keep in
    // sync, and signing in lands on the request form (Requirement 12.3).
    await waitFor(() => {
      expect(screen.getByText(`login-from:${target}`)).toBeInTheDocument()
    })
  })

  it('sends a signed-in visitor straight to the request form', async () => {
    replyWith(tutorReply(TUTOR))
    renderPage({ status: 'authenticated' })

    const cta = await screen.findByRole('link', { name: /request this tutor/i })
    expect(cta).toHaveAttribute('href', target)

    await userEvent.click(cta)

    // The tutor arrives preselected, so the visitor does not have to find and
    // re-pick the tutor they were just reading.
    expect(await screen.findByText(`request-search:?tutorId=${TUTOR_ID}`)).toBeInTheDocument()
  })

  it('still sends a visitor whose session is still being checked to login', async () => {
    // Redirecting before `/api/auth/me` answers would bounce signed-in visitors
    // out on every reload. LoginPage forwards an already-signed-in visitor
    // straight on, so the detour costs nothing.
    replyWith(tutorReply(TUTOR))
    renderPage({ status: 'unknown' })

    await userEvent.click(await screen.findByRole('link', { name: /request this tutor/i }))

    await waitFor(() => {
      expect(screen.getByText(`login-from:${target}`)).toBeInTheDocument()
    })
  })
})
