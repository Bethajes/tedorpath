import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RequestDetailPage } from '@/features/account/RequestDetailPage'
import { AssignmentDetailPage } from '@/features/assignments/AssignmentDetailPage'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { resetAuthState } from '@/features/auth/authStore'
import { ForgotPasswordPage } from '@/features/auth/pages/RecoveryPages'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { FaqPage } from '@/features/content/PublicPages'
import { TutorOrCountryPage } from '@/features/discovery/LandingPages'
import { TutorOnboardingPage } from '@/features/tutorOnboarding/TutorOnboardingPage'
import { TutorRequestForm } from '@/features/tutorRequest/TutorRequestForm'
import { TutorDirectoryPage } from '@/features/tutors/TutorDirectoryPage'
import { formatMoney } from '@/lib/format'

/** Screens added with the marketplace. The API is stubbed at `fetch`. */

type Handler = (body: Record<string, unknown>, url: URL) => unknown
class Refusal {
  status: number
  error: { code: string; message: string }
  constructor(status: number, error: { code: string; message: string }) {
    this.status = status
    this.error = error
  }
}

let calls: { method: string; path: string; search: string; body: Record<string, unknown> }[]

function serve(routes: Record<string, Handler>) {
  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const url = new URL(input, 'http://localhost')
    const method = init.method ?? 'GET'
    const body = init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}
    calls.push({ method, path: url.pathname, search: url.search, body })
    const handler = routes[`${method} ${url.pathname}`]
    const result = handler ? handler(body, url) : new Refusal(404, { code: 'NOT_FOUND', message: 'Not found.' })
    return result instanceof Refusal
      ? new Response(JSON.stringify({ success: false, error: result.error }), { status: result.status })
      : new Response(JSON.stringify({ success: true, data: result }), { status: 200 })
  })
}

const person = (overrides = {}) => ({
  user: { id: 'u1', name: 'Sara Bekele', email: 'sara@example.com', role: 'CLIENT', image: null, createdAt: '2026-01-01T00:00:00Z', accountType: 'STUDENT', ...overrides },
})
const emptyPage = { items: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 0 } }

function open(path: string, route: string, element: ReactElement) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={route} element={element} />
          <Route path="*" element={<p>Another page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

beforeEach(() => {
  calls = []
  resetAuthState()
  vi.stubGlobal('scrollTo', vi.fn())
})
afterEach(() => vi.unstubAllGlobals())

describe('an assignment', () => {
  const request = { subject: 'Physics', educationLevel: 'High School', description: 'Waves', learningMode: 'Online', city: null, country: null, preferredDays: null, preferredTime: null, budget: null, clientName: 'Almaz' }
  const contact = { fullName: 'Almaz Tadesse', phone: '+251 911 000 111', telegramUsername: null, email: null, location: null, child: null }

  it('shows contact details only after accepting', async () => {
    let status = 'OFFERED'
    const view = () => ({ id: 'a1', status, message: null, createdAt: '2026-01-01T00:00:00Z', request, contact: status === 'ACCEPTED' ? contact : null })
    serve({
      'GET /api/auth/me': () => person({ role: 'TUTOR', accountType: 'TUTOR' }),
      'GET /api/assignments/a1': view,
      'POST /api/assignments/a1/accept': () => ((status = 'ACCEPTED'), view()),
    })
    open('/tutor/assignments/a1', '/tutor/assignments/:id', <AssignmentDetailPage />)

    await screen.findByText(/contact details as soon as you accept/)
    expect(screen.queryByText(/911/)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }))
    expect(await screen.findByRole('link', { name: /Call/ })).toHaveAttribute('href', 'tel:+251911000111')
  })
})

describe('a request', () => {
  const detail = { id: 'r1', subject: 'Physics', educationLevel: 'High School', description: 'Waves', learningMode: 'Online', status: 'MATCHING', createdAt: '2026-01-01T00:00:00Z', child: null, tutor: null, onlinePaymentAvailable: false, paymentIntents: [], events: [{ id: 'e1', toStatus: 'PENDING', note: null, createdAt: '2026-01-01T00:00:00Z' }] }

  it('asks before cancelling, and explains a refusal', async () => {
    serve({
      'GET /api/auth/me': () => person(),
      'GET /api/account/requests/r1': () => detail,
      'POST /api/account/requests/r1/cancel': () => new Refusal(409, { code: 'CANNOT_CANCEL', message: 'This request can no longer be cancelled here.' }),
    })
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true
    }
    open('/dashboard/requests/r1', '/dashboard/requests/:id', <RequestDetailPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel request' }))
    expect(calls.some((c) => c.method === 'POST')).toBe(false)
    const dialog = screen.getByText('Cancel this request?').closest('dialog')!
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel request', hidden: true }))
    expect(await screen.findByText('This request can no longer be cancelled here.')).toBeInTheDocument()
  })

  it('lets a parent choose a child and carries over what we know', async () => {
    serve({
      'GET /api/auth/me': () => person({ accountType: 'PARENT' }),
      'GET /api/subjects': () => [{ name: 'Astronomy' }],
      'GET /api/account/children': () => [{ id: 'c1', name: 'Liya', educationLevel: 'Primary School', grade: null, learningNotes: null }],
      'POST /api/tutor-requests': () => ({ id: 'r9' }),
    })
    open('/request-tutor', '/request-tutor', <TutorRequestForm />)
    await userEvent.selectOptions(await screen.findByLabelText(/who is this for/i), 'Liya')
    expect(screen.getByLabelText(/education level/i)).toHaveValue('Primary School')
    expect(screen.getByLabelText(/full name/i)).toHaveValue('Sara Bekele')
    await userEvent.type(screen.getByLabelText(/phone number/i), '+251911000111')
    // A subject an administrator added, which the app was not built with.
    await userEvent.selectOptions(screen.getByLabelText(/^subject/i), 'Astronomy')
    await userEvent.selectOptions(screen.getByLabelText(/learning mode/i), 'Online')
    await userEvent.type(screen.getByLabelText(/what do you need help with/i), 'The planets and the moon')
    await userEvent.click(screen.getByRole('button', { name: /send tutor request/i }))
    expect(await screen.findByRole('link', { name: 'Follow this request' })).toHaveAttribute('href', '/dashboard/requests/r9')
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ childId: 'c1', subject: 'Astronomy' })
  })
})

describe('access', () => {
  it('tells a signed-in client that the admin area is not theirs', async () => {
    serve({ 'GET /api/auth/me': () => person() })
    open('/admin', '/admin', <RequireAuth admin><p>Secret figures</p></RequireAuth>)
    expect(await screen.findByText('This area is for administrators')).toBeInTheDocument()
    expect(screen.queryByText('Secret figures')).toBeNull()
  })

  it('lets an administrator in', async () => {
    serve({ 'GET /api/auth/me': () => person({ role: 'ADMIN' }) })
    open('/admin', '/admin', <RequireAuth admin><p>Secret figures</p></RequireAuth>)
    expect(await screen.findByText('Secret figures')).toBeInTheDocument()
  })

  it('introduces the application to a visitor instead of sending them away', async () => {
    serve({})
    open('/become-a-tutor', '/become-a-tutor', <TutorOnboardingPage />)
    expect(await screen.findByRole('link', { name: 'Start your application' })).toHaveAttribute('href', '/register?as=tutor')
  })
})

describe('discovery', () => {
  const places = [{ code: 'KE', name: 'Kenya', slug: 'kenya', tutors: 2, cities: [{ name: 'Nairobi', slug: 'nairobi', tutors: 2 }] }]
  const landing = { status: 200, index: true, title: 'Tutors in Kenya', description: '', heading: 'Tutors in Kenya', body: 'There are 2 reviewed tutors in Kenya.', breadcrumbs: [], links: [{ name: 'Tutors in Nairobi', path: '/tutors/kenya/nairobi' }], place: { countryCode: 'KE', country: 'Kenya', countrySlug: 'kenya' } }

  it('filters by country, then offers that country’s cities', async () => {
    serve({ 'GET /api/tutors': () => emptyPage, 'GET /api/public/places': () => places, 'GET /api/subjects': () => [] })
    open('/tutors', '/tutors', <TutorDirectoryPage />)
    await screen.findByRole('option', { name: 'Kenya (2)' })
    expect(screen.queryByLabelText('City')).toBeNull()
    await userEvent.selectOptions(screen.getByLabelText('Country'), 'kenya')
    await userEvent.selectOptions(await screen.findByLabelText('City'), 'nairobi')
    await waitFor(() => {
      const last = calls.filter((c) => c.path === '/api/tutors').at(-1)!
      expect(last.search).toContain('country=kenya')
      expect(last.search).toContain('city=nairobi')
    })
  })

  it('searches once the visitor stops typing', async () => {
    serve({ 'GET /api/tutors': () => emptyPage })
    open('/tutors', '/tutors', <TutorDirectoryPage />)
    await userEvent.type(await screen.findByRole('searchbox'), 'chemistry')
    await waitFor(() => expect(calls.some((c) => c.search.includes('q=chemistry'))).toBe(true), { timeout: 2000 })
    expect(calls.filter((c) => c.search.includes('q=')).length).toBe(1)
  })

  it('shows a country page at /tutors/kenya and always filters by it', async () => {
    serve({ 'GET /api/public/page': () => landing, 'GET /api/tutors': () => emptyPage, 'GET /api/public/places': () => places })
    open('/tutors/kenya', '/tutors/:id', <TutorOrCountryPage />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Tutors in Kenya' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tutors in Nairobi' })).toHaveAttribute('href', '/tutors/kenya/nairobi')
    await waitFor(() => expect(calls.find((c) => c.path === '/api/tutors')?.search).toContain('country=kenya'))
    expect(screen.queryByLabelText('Country')).toBeNull()
  })
})

describe('help', () => {
  it('searches questions', async () => {
    serve({ 'GET /api/content/faqs': () => [
      { id: '1', category: 'Tutors', question: 'Who sees my documents?', answer: 'Only our team.' },
      { id: '2', category: 'Lessons', question: 'Are lessons online?', answer: 'They can be.' },
    ] })
    open('/faq', '/faq', <FaqPage />)
    await screen.findByText('Who sees my documents?')
    await userEvent.type(screen.getByRole('searchbox'), 'online')
    expect(screen.queryByText('Who sees my documents?')).toBeNull()
    expect(screen.getByText('Are lessons online?')).toBeInTheDocument()
  })

  it('says so when password reset email is not available', async () => {
    serve({ 'POST /api/auth/forgot-password': () => new Refusal(503, { code: 'EMAIL_UNAVAILABLE', message: 'Password reset by email is not available yet. Please contact us.' }) })
    open('/forgot-password', '/forgot-password', <ForgotPasswordPage />)
    await userEvent.type(screen.getByLabelText(/email/i), 'sara@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send link' }))
    expect(await screen.findByText(/not available yet/)).toBeInTheDocument()
  })
})

describe('money', () => {
  it('names the currency, and never guesses one', () => {
    expect(formatMoney('1200.50', 'ETB').replace(/\s/g, ' ')).toBe('ETB 1,200.50')
    expect(formatMoney(400, null)).toBe('400')
  })
})
