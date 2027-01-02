import { Link, useParams } from 'react-router-dom'
import { useCallback, useState } from 'react'

import { Container, PageShell } from '@/components/layout/PageShell'
import { useAuth } from '@/features/auth/useAuth'
import { VerifiedBadge } from '@/features/tutors/components/VerifiedBadge'
import { primaryRate } from '@/features/tutors/formatRate'
import { getTutor } from '@/features/tutors/tutors.api'
import { TEACHING_MODE_LABELS, type TutorDetailDTO } from '@/features/tutors/tutors.types'
import { ApiError, resolveImageUrl } from '@/lib/api'
import { cn } from '@/lib/cn'
import { DAYS, QUALIFICATIONS, TIMES, labelOf } from '@/lib/format'
import { useAsyncData } from '@/lib/useAsyncData'
import { NotFoundPage } from '@/pages/NotFoundPage'

/**
 * A single tutor's public profile, at `/tutors/:id`.
 *
 * Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 12.1, 12.2, 12.3, 31.1–31.7
 *
 * WHAT THIS PAGE DOES NOT SHOW
 *
 * No reviews, no star ratings, no review count, no "hours taught", no response
 * time, no student count, no testimonials, no "trusted by N families" (Requirement
 * 10.4). The API has no model behind any of them. A number on a profile that the
 * database cannot produce is the single most misleading thing this page could put
 * in front of somebody choosing where to spend money, and it would be worse than
 * leaving the space empty — an empty space is honest.
 *
 * The one claim that *is* made is "Tedor Verified", and only where an administrator
 * has genuinely marked the tutor's documents verified. See `VerifiedBadge`.
 *
 * The page is public (Requirement 12.1): reading a profile never requires an
 * account. Only the request action does, and it handles that itself rather than
 * wrapping the page in a guard.
 */

const GENERIC_LOAD_ERROR = 'We could not load this tutor profile. Please try again.'

/**
 * Fetch the profile, folding a 404 into `null`.
 *
 * `getTutor` answers NOT_FOUND both for an id that was never valid and for a
 * profile that exists but is not APPROVED, and Requirement 10.2 sends both to the
 * 404 page. Returning `null` rather than throwing keeps that distinction out of the
 * render. Every other failure still propagates so the visitor gets a message and a
 * retry instead of a dead end.
 */
async function loadTutorProfile(id: string): Promise<TutorDetailDTO | null> {
  try {
    return await getTutor(id)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

/** Up to two initials for the placeholder photo. Empty when there are no letters. */
function initialsOf(displayName: string): string {
  const words = displayName.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ''

  const first = words[0][0] ?? ''
  const last = words.length > 1 ? (words[words.length - 1][0] ?? '') : ''
  return (first + last).toUpperCase()
}

/**
 * The tutor's photo, or an initials tile when there is none.
 *
 * Both branches expose the same accessible name so the page reads identically
 * whether or not a photo was uploaded (Requirement 10.5). A stored URL can stop
 * resolving after the fact, so the fallback is triggered by the load failing and
 * not only by the field being null — otherwise the browser shows its own
 * broken-image glyph.
 *
 * Squared rather than circular. A marketplace profile is a professional headshot,
 * and a round crop of one clips the top of the head on every mobile screen; the
 * rounded rectangle also matches the card shape used in the directory.
 */
function ProfilePhoto({
  displayName,
  photoUrl,
}: {
  displayName: string
  photoUrl: string | null
}) {
  const [photoBroken, setPhotoBroken] = useState(false)
  const label = `${displayName} profile photo`
  const src = photoBroken ? null : resolveImageUrl(photoUrl)

  if (src) {
    return (
      <img
        src={src}
        alt={label}
        width={112}
        height={112}
        loading="eager"
        fetchPriority="high"
        onError={() => setPhotoBroken(true)}
        className="h-24 w-24 shrink-0 rounded-2xl border border-ink-200 bg-ink-100 object-cover sm:h-28 sm:w-28"
      />
    )
  }

  const initials = initialsOf(displayName)

  return (
    <div
      role="img"
      aria-label={`${label} placeholder`}
      className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-brand-200 bg-brand-50 text-2xl font-semibold text-brand-700 sm:h-28 sm:w-28"
    >
      {initials ? (
        <span aria-hidden="true">{initials}</span>
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          className="h-11 w-11"
        >
          <circle cx="12" cy="8.5" r="3.4" />
          <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
        </svg>
      )}
    </div>
  )
}

/** A short value, rendered only when the tutor actually supplied it. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      {/* A middot rather than a colon: it reads as a fact list, not a table. */}
      <span aria-hidden="true" className="text-ink-300">
        ·
      </span>
      <span className="text-sm text-ink-600">
        <span className="sr-only">{label}: </span>
        {value}
      </span>
    </div>
  )
}

/** Where the tutor is, linked to the other tutors in that city and country. */
function PlaceFact({ tutor }: { tutor: TutorDetailDTO }) {
  if (!tutor.country || !tutor.countrySlug) {
    return tutor.location ? <Fact label="Location" value={tutor.location} /> : null
  }
  const linkClass = 'underline decoration-ink-300 underline-offset-2 hover:text-ink-900'
  return (
    <div className="flex items-baseline gap-1.5">
      <span aria-hidden="true" className="text-ink-300">
        ·
      </span>
      <span className="text-sm text-ink-600">
        <span className="sr-only">Location: </span>
        {tutor.city && tutor.citySlug ? (
          <>
            <Link to={`/tutors/${tutor.countrySlug}/${tutor.citySlug}`} className={linkClass}>
              {tutor.city}
            </Link>
            {', '}
          </>
        ) : null}
        <Link to={`/tutors/${tutor.countrySlug}`} className={linkClass}>
          {tutor.country}
        </Link>
      </span>
    </div>
  )
}

function qualificationLine(tutor: TutorDetailDTO): string {
  if (!tutor.qualificationLevel) return ''
  return [labelOf(QUALIFICATIONS, tutor.qualificationLevel), tutor.fieldOfStudy, tutor.institution]
    .filter(Boolean)
    .join(', ')
}

function availabilityLine(tutor: TutorDetailDTO): string {
  const days = (tutor.availableDays ?? []).map((day) => labelOf(DAYS, day)).join(', ')
  const times = (tutor.availableTimes ?? []).map((time) => labelOf(TIMES, time).toLowerCase()).join(', ')
  return days && times ? `${days} (${times})` : days || times
}

/** The facts a tutor picked from a list, then what they wrote themselves. */
function joined(parts: (string | null)[]): string | null {
  return parts.filter(Boolean).join('\n') || null
}

/**
 * The link a visitor uses to ask this tutor for a lesson.
 *
 * Signed in, it goes straight to the request form with this tutor preselected.
 * Signed out, it goes to `/login` carrying the destination in the router's
 * `state.from` — the same shape `RequireAuth` and `LoginPage` already read, so
 * signing in lands on `/request-tutor?tutorId=<id>` (Requirements 12.2, 12.3).
 *
 * While the session is still being checked the visitor is treated as signed out,
 * which is the safe direction: `LoginPage` redirects an already-signed-in visitor
 * straight to `state.from`, so the worst case is a brief detour through a page they
 * are immediately forwarded off.
 *
 * A `<Link>`, not a `<button>`: right-clicking to open the request form in a new
 * tab works, and the target is a real href.
 *
 * The two placements differ in wording on purpose. Two links with identical names
 * are two indistinguishable links to a screen-reader user, and this page is read
 * aloud more often than it is clicked — so the hero says what it does to this tutor
 * and the sidebar says what it starts.
 */
function RequestTutorLink({
  tutor,
  variant,
  className,
}: {
  tutor: TutorDetailDTO
  variant: 'primary' | 'panel'
  className?: string
}) {
  const { status } = useAuth()

  const target = `/request-tutor?tutorId=${encodeURIComponent(tutor.id)}`
  const signedIn = status === 'authenticated'

  return (
    <Link
      to={signedIn ? target : '/login'}
      state={signedIn ? undefined : { from: target }}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors',
        variant === 'primary'
          ? 'bg-accent-500 px-5 py-3 text-base text-white shadow-sm hover:bg-accent-600'
          : 'w-full bg-accent-500 px-4 py-3 text-sm text-white hover:bg-accent-600',
        className,
      )}
    >
      {variant === 'primary' ? 'Request This Tutor' : 'Request a lesson'}
    </Link>
  )
}

/**
 * The price, as a reader sees it: "1,500 ETB / hour".
 *
 * A single string, not a `<dt>`/`<dd>` pair split across two blocks. The rate and
 * its unit are one number — splitting them leaves the text content as
 * "1,500 ETBper hour", which is how a screen reader pronounces it and how anything
 * scraping the page reads it.
 *
 * No second price anywhere on this page, and no control to reveal one. The server
 * sends one rate, chosen by the visitor's own market, so there is nothing to show
 * beside it even if a component tried.
 */
function PriceLine({ tutor, className }: { tutor: TutorDetailDTO; className?: string }) {
  const rate = primaryRate(tutor)

  if (!rate) {
    return (
      <p className={cn('text-sm text-ink-500', className)}>
        This tutor has not set a rate for your market.
      </p>
    )
  }

  return (
    <p className={cn('flex items-baseline gap-2', className)}>
      <span className="text-2xl font-bold tracking-[-0.01em] text-ink-900">{rate}</span>
      <span className="text-sm text-ink-500">/ hour</span>
    </p>
  )
}

/**
 * One labelled block of the tutor's own words.
 *
 * A heading and prose on the page background, not a card. These used to be one
 * bordered card each, which meant a profile of six fields had six boxes, four of
 * them around two lines of text, and the page read as a form rather than a
 * person's page. Headings plus whitespace are enough separation, and they let the
 * one card that earns a border — the request panel — actually mean something.
 *
 * A section is still rendered when the tutor left it empty, saying so plainly.
 * Hiding it would leave a visitor wondering whether the page had failed to load
 * that part; "not provided yet" answers the question the empty space raises,
 * without inventing a placeholder value (Requirement 10.4).
 */
function ProseSection({
  title,
  value,
  emptyMessage,
}: {
  title: string
  value: string | null
  emptyMessage: string
}) {
  return (
    <section>
      <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">{title}</h2>
      {value ? (
        <p className="mt-2 whitespace-pre-line text-[0.95rem] leading-relaxed text-ink-700">
          {value}
        </p>
      ) : (
        <p className="mt-2 text-[0.95rem] text-ink-500">{emptyMessage}</p>
      )}
    </section>
  )
}

/** A titled list of short values, or a plain note when the list is empty. */
function ChipList({
  title,
  values,
  listLabel,
  emptyMessage,
}: {
  title: string
  values: string[]
  listLabel: string
  emptyMessage: string
}) {
  return (
    <section>
      <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">{title}</h2>
      {values.length > 0 ? (
        <ul aria-label={listLabel} className="mt-2 flex flex-wrap gap-1.5">
          {values.map((value) => (
            <li
              key={value}
              className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-700"
            >
              {value}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[0.95rem] text-ink-500">{emptyMessage}</p>
      )}
    </section>
  )
}

/** The profile itself. Only reached with data in hand. */
function TutorProfile({ tutor }: { tutor: TutorDetailDTO }) {
  return (
    <PageShell>
      <Container className="max-w-6xl">
        <TutorProfileView tutor={tutor} />
      </Container>
    </PageShell>
  )
}

/**
 * Everything a visitor reads about one tutor, and nothing else.
 *
 * Split out from the page's loading, error and 404 states so the markup can be
 * checked on its own, without a fetch and without the shared header and footer
 * between a query and the content it is about.
 *
 * LAYOUT
 *
 * A single-column header, then two columns on desktop: the detail on the left, and
 * the request action in a sticky panel on the right. The panel is sticky rather
 * than fixed for one reason — on a long profile, a visitor who has just finished
 * reading about experience and education is exactly the person who wants the button,
 * and on a short one the panel sits under the header without leaving a gap. Below
 * `lg` the panel follows the content, which on a phone is the order that works:
 * read, then act.
 *
 * WHERE THE PRICE LIVES
 *
 * Once, in the request panel, beside the button that commits to a lesson. It used to
 * appear here as well, under a heading and a divider, with the market spelled out
 * beneath it — the same number twice on one screen, in the layout's most prominent
 * position, above the biography.
 *
 * That is not where a visitor needs it. The header is scanned for who this is and
 * what they cover; the price is a qualification on the decision, and the decision is
 * made at the end. So the header carries the tutor and the action, and the panel
 * carries the price and the action. One number, one place, and the one that matters
 * is next to the button.
 */
export function TutorProfileView({ tutor }: { tutor: TutorDetailDTO }) {
  const subjectNames = tutor.subjects.map((subject) => subject.name)

  return (
    <>
      {/*
        HEADER

        Photo, name, headline, badge, then the short facts on one wrapped line, then
        the price and the action side by side.

        Facts are a single flowing line separated by middots rather than a grid of
        labelled cells. A four-column definition list gave every fact the same weight
        and turned "teaches online" into a heading; on one line they read as a
        sentence, which is what they are. Optional facts are omitted rather than
        shown empty — a blank "Location" cell would claim there is no location, which
        is not the same as the tutor not having set one.
      */}
      <header className="border-b border-ink-200 pb-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:gap-6">
          <ProfilePhoto displayName={tutor.displayName} photoUrl={tutor.profilePhotoUrl} />

          <div className="min-w-0 flex-1">
            {/*
              The display name is the page's <h1>: what the visitor came to read.
              Every section below is an <h2> under it, so the heading order never
              skips a level (Requirement 10.5).
            */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink-900 sm:text-3xl">
                {tutor.displayName}
              </h1>
              {tutor.verified ? <VerifiedBadge /> : null}
            </div>

            <p className="mt-1.5 text-[1.05rem] leading-relaxed text-ink-600">
              {tutor.headline}
            </p>

            {/*
              Subjects as compact tags in the header, where a visitor decides whether
              to keep reading. They are also listed in the main column below — not a
              duplication but a summary: a tag says "maths, physics" at a glance, the
              section below is where the full list is readable and navigable. The
              header's "View subjects" jump link went away with this, since a link
              whose destination was on screen two hundred pixels below was worse than
              the tags themselves.
            */}
            {subjectNames.length > 0 ? (
              <ul aria-label="Subjects" className="mt-3 flex flex-wrap gap-1.5">
                {subjectNames.map((name) => (
                  <li
                    key={name}
                    className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-800"
                  >
                    {name}
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
              <Fact label="Teaching mode" value={TEACHING_MODE_LABELS[tutor.teachingMode]} />
              <PlaceFact tutor={tutor} />
              {tutor.experienceYears ? (
                <Fact
                  label="Experience"
                  value={`${tutor.experienceYears} ${tutor.experienceYears === 1 ? 'year' : 'years'} of teaching`}
                />
              ) : null}
              {/*
                Languages as a real list rather than a comma-joined string, so a
                screen reader can count and navigate them. "Amharic, English" read
                as one run of text gives no way to tell how many there are.
                Requirements: 31.1, 31.3
              */}
              {tutor.languages.length > 0 ? (
                <div className="flex items-baseline gap-1.5">
                  <span aria-hidden="true" className="text-ink-300">
                    ·
                  </span>
                  <ul aria-label="Languages" className="flex flex-wrap items-baseline gap-x-1.5">
                    {tutor.languages.map((language) => (
                      <li key={language} className="text-sm text-ink-600">
                        {language}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            {/*
              The one action this page exists to prompt, in the header beside the
              name. It used to sit in a full-width row of its own under the facts,
              paired with the price and a divider — three horizontal bands before any
              content, for one button.

              The price is not beside it. It is in the request panel below, beside the
              second, identical call to action, and it is the only place on the page
              that states what a lesson costs. A visitor reads the tutor, decides, and
              then sees the price next to the button that commits them — which is the
              moment the number is actually useful, and it saves the page repeating
              itself above the fold.
            */}
            <div className="mt-5">
              <RequestTutorLink tutor={tutor} variant="primary" className="sm:w-auto" />
            </div>
          </div>
        </div>
      </header>


      {/*
        MAIN

        `lg` is where the two columns start. Below it, one column, main content
        first and the request panel after — the order that works on a phone, where
        acting before reading is a purchase nobody wants to make.
      */}
      <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-9">
          <ProseSection
            title="About"
            value={tutor.bio}
            emptyMessage="This tutor has not added a bio yet."
          />

          {/*
            Subjects are repeated in full below the about text. The header tags are a
            glance; this is the complete, readable, screen-reader-navigable list, and
            it is where somebody looking for "does this tutor cover chemistry" expects
            to find it rather than having to count header tags.
          */}
          <ChipList
            title="Subjects"
            values={subjectNames}
            listLabel="Subjects"
            emptyMessage="No subjects listed yet."
          />

          <ChipList
            title="Student levels"
            values={tutor.studentLevels}
            listLabel="Student levels"
            emptyMessage="No student levels listed yet."
          />

          <ProseSection
            title="Experience"
            value={tutor.experience}
            emptyMessage="This tutor has not listed their experience yet."
          />

          <ProseSection
            title="Education"
            value={joined([qualificationLine(tutor), tutor.education])}
            emptyMessage="This tutor has not listed their education yet."
          />

          <ProseSection
            title="Availability"
            value={joined([availabilityLine(tutor), tutor.availability])}
            emptyMessage="This tutor has not listed their availability yet."
          />
        </div>

        {/*
          THE REQUEST PANEL

          The one card on the page. It earns its border because it is an action with
          supporting copy, not a box around two lines of text.

          This is the only place on the page that states what a lesson costs, and the
          reason is placement rather than tidiness: the price qualifies the decision,
          so it belongs beside the button that makes it — which is also where a visitor
          who has read the whole profile has arrived.
        */}
        <aside className="w-full lg:shrink-0">
          <div className="lg:sticky lg:top-24">
            <div className="rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">
                Work with {tutor.displayName}
              </h2>

              <PriceLine tutor={tutor} className="mt-3" />

              <div className="mt-4">
                <RequestTutorLink tutor={tutor} variant="panel" />
              </div>

              <p className="mt-3 text-sm leading-relaxed text-ink-600">
                Tell us what you need to learn. Our team checks that {tutor.displayName} is
                available and gets back to you. No payment is taken now.
              </p>

              {/*
                The one reassurance that is true and checkable. Not "trusted by
                families", not "usually replies quickly" — neither has a model behind
                it. This is a statement about what the platform does.
              */}
              <p className="mt-3 border-t border-ink-100 pt-3 text-xs text-ink-500">
                {tutor.displayName} sets their own rate. We never convert it between
                markets.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </>
  )
}

export function TutorProfilePage() {
  const { id = '' } = useParams()

  /*
   * One fetch, no market parameter, and no waiting for anything first.
   *
   * This page used to hold its mount until a market had been resolved, because the
   * rate the server sends depends on it — so it fetched, got a price, and if the
   * market then landed differently it fetched again. Two requests for one page view,
   * and a price briefly on screen that was not the price being displayed.
   *
   * None of that is needed now. The server resolves the market from the same
   * account, cookie and network it resolved the directory's with, and sends one
   * rate, so the page asks once and renders it.
   */
  return <LoadedTutorProfile id={id} />
}

function LoadedTutorProfile({ id }: { id: string }) {
  const load = useCallback(() => loadTutorProfile(id), [id])

  const { data, loading, error, reload } = useAsyncData<TutorDetailDTO | null>(
    load,
    [id],
    (err) => (err instanceof Error ? err.message : GENERIC_LOAD_ERROR),
  )

  if (loading) {
    return (
      <PageShell>
        <Container className="max-w-6xl">
          <p role="status" className="py-16 text-center text-sm text-ink-500">
            Loading tutor profile…
          </p>
        </Container>
      </PageShell>
    )
  }

  if (error) {
    return (
      <PageShell>
        <Container className="max-w-6xl">
          <div role="alert" className="py-16 text-center">
            <p className="text-sm text-ink-700">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-4 text-sm font-medium text-brand-700 underline underline-offset-4 hover:text-brand-800"
            >
              Try again
            </button>
          </div>
        </Container>
      </PageShell>
    )
  }

  if (data === null) return <NotFoundPage />

  return <TutorProfile tutor={data} />
}
