/**
 * The marketplace, end to end: real Express app, real PostgreSQL, real files.
 * Only the payment provider is a stand-in, served from this process.
 */
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'

const files = mkdtempSync(path.join(tmpdir(), 'tedor-test-'))
process.env.UPLOAD_DIR = path.join(files, 'public')
process.env.PRIVATE_UPLOAD_DIR = path.join(files, 'private')

const { createApp } = await import('../src/app.js')
const { closePrisma, prisma } = await import('../src/lib/prisma.js')
const { csvCell } = await import('../src/modules/finance/index.js')
const { createAuthToken } = await import('../src/modules/auth/service.js')
const { signedInAdmin, signedInUser } = await import('./helpers/session.mjs')

let server
let base
let admin
let subject

before(async () => {
  server = createApp().listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  base = `http://127.0.0.1:${server.address().port}`
  admin = await signedInAdmin()
  const id = crypto.randomUUID().slice(0, 8)
  subject = await prisma.subject.create({
    data: { name: `Botany ${id}`, slug: `botany-${id}`, category: 'Test', description: 'Plants.' },
  })
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
  await closePrisma()
  rmSync(files, { recursive: true, force: true })
})

async function api(url, { as, body, method, headers, raw } = {}) {
  const isForm = body instanceof FormData
  const response = await fetch(base + url, {
    method: method ?? (body ? 'POST' : 'GET'),
    headers: {
      ...(as && { cookie: as.cookie }),
      ...(body && !isForm && { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body && !isForm ? JSON.stringify(body) : body,
    redirect: 'manual',
  })
  if (raw) return response
  const json = await response.json()
  return { status: response.status, data: json.data, error: json.error, headers: response.headers }
}

const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF')
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
function upload(field, content, name, fields = {}) {
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) form.append(key, value)
  form.append(field, new Blob([content]), name)
  return form
}

const unique = () => crypto.randomUUID().slice(0, 8)

const BIO =
  'I have taught plant science to secondary and university students for nine years, with practical sessions, clear notes and regular exercises that build confidence before exams.'

async function approvedTutor(overrides = {}) {
  const person = await signedInUser({ role: 'TUTOR', accountType: 'TUTOR' })
  const profile = await prisma.tutorProfile.create({
    data: {
      userId: person.user.id,
      displayName: `Tutor ${unique()}`,
      slug: `tutor-${unique()}`,
      headline: 'Botany for every level',
      bio: BIO,
      teachingMode: 'BOTH',
      studentLevels: ['High School'],
      countryCode: 'ET',
      city: 'Addis Ababa',
      citySlug: 'addis-ababa',
      rates: { create: [{ marketCode: 'ETB', amount: 500 }, { marketCode: 'USD', amount: 9 }] },
      profileStatus: 'APPROVED',
      contactPhone: '+251911999888',
      subjects: { create: { subjectId: subject.id } },
      ...overrides,
    },
  })
  return { ...person, profile }
}

const requestBody = (overrides = {}) => ({
  fullName: 'Almaz Bekele Tadesse',
  phone: '+251911000111',
  subject: subject.name,
  educationLevel: 'High School',
  learningMode: 'Either',
  helpDescription: 'Help with plant biology before final exams.',
  preferredLocation: 'House 12, Bole',
  countryCode: 'ET',
  city: 'Addis Ababa',
  ...overrides,
})

async function newRequest(client, overrides) {
  const { status, data, error } = await api('/api/tutor-requests', { as: client, body: requestBody(overrides) })
  assert.equal(status, 201, JSON.stringify(error))
  return data.id
}

const assign = (id, tutor) =>
  api(`/api/admin/tutor-requests/${id}/assignments`, { as: admin, body: { tutorProfileId: tutor.profile.id } })

describe('the whole journey, through the public API only', () => {
  const email = `journey-${unique()}@test.local`
  const name = `Dawit Lemma${unique()}`
  let student
  let tutor
  let profileId
  let requestId
  let assignmentId
  let slug

  const session = (response) => ({ cookie: response.headers.get('set-cookie').split(';')[0] })
  const statusSeen = async () => (await api(`/api/account/requests/${requestId}`, { as: student })).data.status

  it('1-2. a student registers and signs in', async () => {
    const credentials = { email, password: 'a-long-password' }
    const registered = await api('/api/auth/register', { body: { name: 'Sara', accountType: 'STUDENT', ...credentials } })
    assert.equal(registered.status, 201)
    assert.equal(registered.data.user.role, 'CLIENT')
    const login = await api('/api/auth/login', { body: credentials })
    assert.equal(login.status, 200)
    student = session(login)
  })

  it('3-4. searches, finds nobody, and sends a request', async () => {
    const search = await api(`/api/tutors?subject=${subject.slug}`, { as: student })
    assert.equal(search.data.pagination.total, 0)
    requestId = await newRequest(student)
    assert.equal(await statusSeen(), 'PENDING')
  })

  it('5. a tutor applies with documents', async () => {
    const registered = await api('/api/auth/register', {
      body: { name, accountType: 'TUTOR', email: `t-${email}`, password: 'a-long-password' },
    })
    tutor = session(registered)
    const created = await api('/api/tutor-profile', {
      as: tutor,
      body: { displayName: name, headline: 'Plant science', bio: BIO },
    })
    assert.equal(created.status, 201)
    profileId = created.data.id

    const early = await api('/api/tutor-profile/submit', { as: tutor, method: 'POST' })
    assert.equal(early.status, 422)
    for (const field of ['rates', 'countryCode', 'city', 'contactPhone', 'subjects']) {
      assert.ok(early.error.fields.includes(field), `${field} should be required`)
    }

    const saved = await api('/api/tutor-profile', {
      as: tutor,
      method: 'PATCH',
      body: {
        teachingMode: 'BOTH', studentLevels: ['High School'], subjectIds: [subject.id], countryCode: 'KE',
        city: 'Nairobi', rates: { ETB: 1500, USD: 11 }, contactPhone: '+254700000001', experienceYears: 9,
        qualificationLevel: 'MASTER', availableDays: ['SAT'], availableTimes: ['MORNING'], grade12Result: '590 / 700',
      },
    })
    assert.equal(saved.status, 200, JSON.stringify(saved.error))

    const document = await api('/api/tutor-profile/documents', {
      as: tutor,
      body: upload('document', PDF, 'degree.pdf', { kind: 'CERTIFICATE' }),
    })
    assert.equal(document.status, 201)
    const submitted = await api('/api/tutor-profile/submit', { as: tutor, method: 'POST' })
    assert.equal(submitted.status, 200)
    assert.match(submitted.data.applicationReference, /^TT-\d{4}-\d{6}$/)
  })

  it('stays invisible, and unassignable, until approved', async () => {
    assert.equal((await api(`/api/tutors/${profileId}`)).status, 404)
    assert.equal((await assign(requestId, { profile: { id: profileId } })).error.code, 'TUTOR_NOT_AVAILABLE')
  })

  it('6-7. an administrator reviews the documents and approves', async () => {
    const review = await api(`/api/admin/tutors/${profileId}`, { as: admin })
    assert.equal(review.data.grade12Result, '590 / 700')
    assert.equal(review.data.documents.length, 1)
    const file = await api(`/api/admin/documents/${review.data.documents[0].id}/file`, { as: admin, raw: true })
    assert.deepEqual(Buffer.from(await file.arrayBuffer()), PDF)
    const approved = await api(`/api/admin/tutors/${profileId}/status`, {
      as: admin,
      method: 'PATCH',
      body: { status: 'APPROVED', verificationStatus: 'VERIFIED' },
    })
    assert.equal(approved.status, 200)
    slug = approved.data.slug
    assert.equal(slug, name.toLowerCase().replace(' ', '-'))
    assert.equal((await api('/api/auth/me', { as: tutor })).data.user.role, 'TUTOR')
  })

  it('8. the tutor is discoverable internationally, with nothing private exposed', async () => {
    const found = await api('/api/tutors?country=kenya&city=Nairobi&market=USD&maxRate=20&minExperience=5&qualification=MASTER,DOCTORATE&verified=true&day=SAT&time=MORNING')
    assert.ok(found.data.items.some((item) => item.slug === slug))
    const elsewhere = await api('/api/tutors?country=ethiopia&limit=100')
    assert.ok(!elsewhere.data.items.some((item) => item.slug === slug))

    const response = await api(`/api/tutors/${slug}`, { raw: true })
    assert.equal(response.status, 200, 'the public address must open the profile')
    const text = await response.text()
    for (const secret of ['+254700000001', '590 / 700', '@test.local', 'contactPhone', 'adminNotes', 'verificationStatus', 'storageKey']) {
      assert.ok(!text.includes(secret), `${secret} must not be public`)
    }
  })

  it('9-10. is assigned, and the student hears about it', async () => {
    const suggested = await api(`/api/admin/tutor-requests/${requestId}/suggested-tutors`, { as: admin })
    assert.equal(suggested.data[0].id, profileId)
    assert.equal((await assign(requestId, { profile: { id: profileId } })).status, 201)
    assert.equal(await statusSeen(), 'TUTOR_ASSIGNED')
    const inbox = await api('/api/account/notifications', { as: student })
    assert.ok(inbox.data.unread >= 1)
    assert.ok(inbox.data.items.some((n) => n.link === `/dashboard/requests/${requestId}`))
  })

  it('shows the tutor contact details only after they accept', async () => {
    const list = await api('/api/assignments', { as: tutor })
    assignmentId = list.data.items[0].id
    const offer = JSON.stringify(list.data)
    for (const secret of ['+251911000111', 'Bekele', 'House 12']) assert.ok(!offer.includes(secret))
    assert.equal(list.data.items[0].contact, null)

    const accepted = await api(`/api/assignments/${assignmentId}/accept`, { as: tutor, method: 'POST' })
    assert.equal(accepted.data.contact.phone, '+251911000111')
    assert.equal(await statusSeen(), 'ACCEPTED')
  })

  it('11-12. lessons start and finish', async () => {
    const early = await api(`/api/assignments/${assignmentId}/complete`, { as: tutor, method: 'POST' })
    assert.equal(early.status, 409)
    await api(`/api/assignments/${assignmentId}/start`, { as: tutor, method: 'POST' })
    assert.equal(await statusSeen(), 'IN_PROGRESS')
    const done = await api(`/api/assignments/${assignmentId}/complete`, { as: tutor, method: 'POST' })
    assert.equal(done.data.contact, null, 'contact details are withdrawn afterwards')
    const { data } = await api(`/api/account/requests/${requestId}`, { as: student })
    assert.equal(data.status, 'COMPLETED')
    assert.deepEqual(data.events.map((e) => e.toStatus), ['PENDING', 'TUTOR_ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED'])
    assert.ok(!('adminNotes' in data))
  })

  it('leaves an audit trail naming the administrator', async () => {
    const actions = (await prisma.auditLog.findMany({ where: { actorId: admin.user.id } })).map((row) => row.action)
    for (const action of ['DOCUMENT_VIEWED', 'TUTOR_APPROVED', 'REQUEST_ASSIGNED']) assert.ok(actions.includes(action))
  })
})

describe('who may see and do what', () => {
  it('closes every admin endpoint to visitors, clients and tutors', async () => {
    const client = await signedInUser()
    const tutor = await approvedTutor()
    for (const url of ['overview', 'stats', 'users', 'audit-logs', 'tutors', 'tutor-requests', 'finance/summary', 'finance/entries', 'finance/payouts', 'finance/report.csv', 'content/faqs', 'messages']) {
      assert.equal((await api(`/api/admin/${url}`)).status, 401, url)
      assert.equal((await api(`/api/admin/${url}`, { as: client })).status, 403, url)
      assert.equal((await api(`/api/admin/${url}`, { as: tutor })).status, 403, url)
    }
  })

  it('keeps clients out of each other’s requests, children and payments', async () => {
    const [owner, other] = [await signedInUser(), await signedInUser()]
    const id = await newRequest(owner)
    const child = await api('/api/account/children', { as: owner, body: { name: 'Liya', educationLevel: 'Primary School' } })
    assert.equal(child.status, 201)

    assert.equal((await api(`/api/account/requests/${id}`, { as: other })).status, 404)
    assert.equal((await api(`/api/account/requests/${id}/cancel`, { as: other, method: 'POST' })).status, 404)
    assert.equal((await api(`/api/account/children/${child.data.id}`, { as: other, method: 'DELETE' })).status, 404)
    assert.deepEqual((await api('/api/account/requests', { as: other })).data.items, [])

    const borrowed = await api('/api/tutor-requests', { as: other, body: requestBody({ childId: child.data.id }) })
    assert.equal(borrowed.status, 400)
    assert.equal(borrowed.error.fields[0].field, 'childId')
    const own = await newRequest(owner, { childId: child.data.id })
    assert.equal((await api(`/api/account/requests/${own}`, { as: owner })).data.child.name, 'Liya')
  })

  it('keeps tutors out of each other’s assignments and documents', async () => {
    const [mine, theirs] = [await approvedTutor(), await approvedTutor()]
    const id = await newRequest(await signedInUser())
    await assign(id, mine)
    const assignment = (await api('/api/assignments', { as: mine })).data.items[0]
    assert.equal((await api(`/api/assignments/${assignment.id}`, { as: theirs })).status, 404)
    assert.equal((await api(`/api/assignments/${assignment.id}/accept`, { as: theirs, method: 'POST' })).status, 404)

    const { data } = await api('/api/tutor-profile/documents', { as: mine, body: upload('document', PDF, 'id.pdf', { kind: 'IDENTIFICATION' }) })
    assert.equal((await api(`/api/tutor-profile/documents/${data.id}/file`, { as: theirs })).status, 404)
    assert.equal((await api(`/api/tutor-profile/documents/${data.id}/file`)).status, 401)
    assert.equal((await api(`/api/admin/documents/${data.id}/file`, { as: mine })).status, 403)
    assert.equal((await api(`/api/tutor-profile/documents/${data.id}/file`, { as: mine, raw: true })).status, 200)
  })

  it('does not let a tutor approve or verify themselves', async () => {
    const tutor = await approvedTutor({ profileStatus: 'PENDING_REVIEW' })
    for (const body of [{ profileStatus: 'APPROVED' }, { verificationStatus: 'VERIFIED' }, { slug: 'best-tutor' }]) {
      assert.equal((await api('/api/tutor-profile', { as: tutor, method: 'PATCH', body })).status, 422)
    }
  })

  it('removes the verified badge when verified credentials are edited', async () => {
    const tutor = await approvedTutor({ verificationStatus: 'VERIFIED', institution: 'AAU' })
    await api('/api/tutor-profile', { as: tutor, method: 'PATCH', body: { headline: 'New headline' } })
    assert.equal((await api(`/api/tutors/${tutor.profile.slug}`)).data.verified, true)
    await api('/api/tutor-profile', { as: tutor, method: 'PATCH', body: { institution: 'MIT' } })
    assert.equal((await api(`/api/tutors/${tutor.profile.slug}`)).data.verified, false)
  })

  it('locks a suspended person out at once and hides their profile', async () => {
    const tutor = await approvedTutor()
    const { status } = await api(`/api/admin/users/${tutor.user.id}`, { as: admin, method: 'PATCH', body: { status: 'SUSPENDED' } })
    assert.equal(status, 200)
    assert.equal((await api('/api/auth/me', { as: tutor })).status, 401)
    assert.equal((await api(`/api/tutors/${tutor.profile.slug}`)).status, 404)
  })

  it('does not let an administrator lock themselves out', async () => {
    const { status } = await api(`/api/admin/users/${admin.user.id}`, { as: admin, method: 'PATCH', body: { role: 'CLIENT' } })
    assert.equal(status, 422)
  })

  it('refuses writes from another website', async () => {
    const client = await signedInUser()
    const attack = await api('/api/account', { as: client, method: 'PATCH', body: { name: 'Hacked' }, headers: { origin: 'https://evil.example' } })
    assert.equal(attack.status, 403)
    assert.equal(attack.error.code, 'UNTRUSTED_ORIGIN')
  })
})

describe('assigning tutors', () => {
  it('lets only one of two simultaneous assignments through', async () => {
    const [a, b] = [await approvedTutor(), await approvedTutor()]
    const id = await newRequest(await signedInUser())
    const results = await Promise.all([assign(id, a), assign(id, b)])
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409])
    assert.equal(await prisma.tutorAssignment.count({ where: { requestId: id } }), 1)
  })

  it('returns a declined request to matching and does not suggest that tutor again', async () => {
    const tutor = await approvedTutor()
    const id = await newRequest(await signedInUser())
    await assign(id, tutor)
    const offer = (await api('/api/assignments', { as: tutor })).data.items[0]
    const declined = await api(`/api/assignments/${offer.id}/decline`, { as: tutor, body: { reason: 'Fully booked' } })
    assert.equal(declined.status, 200)
    const detail = await api(`/api/admin/tutor-requests/${id}`, { as: admin })
    assert.equal(detail.data.status, 'MATCHING')
    assert.equal(detail.data.assignments[0].declineReason, 'Fully booked')
    const suggested = await api(`/api/admin/tutor-requests/${id}/suggested-tutors`, { as: admin })
    assert.ok(!suggested.data.some((t) => t.id === tutor.profile.id))
  })

  it('cannot fake an acceptance or finish an unanswered offer', async () => {
    const id = await newRequest(await signedInUser())
    const patch = (status) => api(`/api/admin/tutor-requests/${id}`, { as: admin, method: 'PATCH', body: { status } })
    assert.equal((await patch('ACCEPTED')).status, 400)
    await assign(id, await approvedTutor())
    assert.equal((await patch('COMPLETED')).error.code, 'AWAITING_TUTOR')
    assert.equal((await patch('CANCELLED')).status, 200)
    assert.equal((await patch('MATCHING')).error.code, 'REQUEST_CLOSED')
    assert.equal(await prisma.tutorAssignment.count({ where: { activeRequestId: id } }), 0)
  })
})

describe('uploads', () => {
  it('judges a file by its contents, not its name', async () => {
    const tutor = await approvedTutor()
    const html = Buffer.from('<html><script>alert(1)</script></html>')
    const disguised = await api('/api/tutor-profile/documents', { as: tutor, body: upload('document', html, 'cv.pdf', { kind: 'OTHER' }) })
    assert.equal(disguised.status, 415)
    const photo = await api('/api/tutor-profile/photo', { as: tutor, body: upload('photo', html, 'me.png') })
    assert.equal(photo.status, 415)
    const kind = await api('/api/tutor-profile/documents', { as: tutor, body: upload('document', PDF, 'cv.pdf', { kind: 'NOPE' }) })
    assert.equal(kind.status, 400)
  })

  it('refuses files that are too large', async () => {
    const tutor = await approvedTutor()
    const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)])
    const { status, error } = await api('/api/tutor-profile/photo', { as: tutor, body: upload('photo', big, 'big.png') })
    assert.equal(status, 413)
    assert.match(error.message, /5 MB/)
  })

  it('stores, serves, replaces and removes a photo', async () => {
    const tutor = await approvedTutor()
    const first = await api('/api/tutor-profile/photo', { as: tutor, body: upload('photo', PNG, '../../x.png') })
    assert.equal(first.status, 201)
    assert.match(first.data.profilePhotoUrl, /^\/api\/uploads\/[0-9a-f-]{36}\.png$/)
    const served = await api(first.data.profilePhotoUrl, { raw: true })
    assert.equal(served.headers.get('content-type'), 'image/png')
    assert.equal(served.headers.get('x-content-type-options'), 'nosniff')
    const second = await api('/api/tutor-profile/photo', { as: tutor, body: upload('photo', PNG, 'y.png') })
    assert.equal((await api(first.data.profilePhotoUrl, { raw: true })).status, 404, 'the old photo is deleted')
    await api('/api/tutor-profile/photo', { as: tutor, method: 'DELETE' })
    assert.equal((await api(second.data.profilePhotoUrl, { raw: true })).status, 404)
  })

  it('keeps documents out of the public folder', () => {
    const publicFiles = existsSync(process.env.UPLOAD_DIR) ? readdirSync(process.env.UPLOAD_DIR) : []
    assert.ok(!publicFiles.some((name) => name.endsWith('.pdf')))
  })
})

describe('money', () => {
  const entry = (body) => api('/api/admin/finance/entries', { as: admin, body })

  it('refuses to edit or delete a ledger or audit row, even directly in SQL', async () => {
    const { data } = await entry({ type: 'EXPENSE', amount: '10.10', currency: 'ETB' })
    await assert.rejects(prisma.ledgerEntry.update({ where: { id: data.id }, data: { amount: 1 } }))
    await assert.rejects(prisma.ledgerEntry.delete({ where: { id: data.id } }))
    await assert.rejects(prisma.auditLog.deleteMany({ where: { entityId: data.id } }))
    await assert.rejects(prisma.$executeRawUnsafe('TRUNCATE ledger_entries CASCADE'))
    const stored = await prisma.ledgerEntry.findUnique({ where: { id: data.id } })
    assert.equal(stored.amount.toFixed(2), '10.10')
    assert.equal(await prisma.auditLog.count({ where: { entityId: data.id } }), 1)
  })

  it('corrects a mistake with one reversal', async () => {
    const { data } = await entry({ type: 'EXPENSE', amount: '99.99', currency: 'ETB' })
    const reverse = () => api(`/api/admin/finance/entries/${data.id}/reverse`, { as: admin, body: { reason: 'Typed twice' } })
    const reversal = await reverse()
    assert.equal(reversal.status, 201)
    assert.equal(Number(reversal.data.amount), -99.99)
    assert.equal((await reverse()).error.code, 'ALREADY_REVERSED')
  })

  it('adds decimals exactly and never mixes currencies', async () => {
    const tutor = await approvedTutor()
    const earn = (amount, currency) => entry({ type: 'TUTOR_EARNING', amount, currency, tutorProfileId: tutor.profile.id })
    await earn('0.10', 'ETB')
    await earn('0.20', 'ETB')
    await earn('5.00', 'USD')
    const { data } = await api('/api/earnings', { as: tutor })
    assert.deepEqual(
      data.balances.map((b) => [b.currency, Number(b.available)]).sort(),
      [['ETB', 0.3], ['USD', 5]],
    )
  })

  it('rejects bad amounts and currencies', async () => {
    for (const bad of [{ amount: '0' }, { amount: '-5' }, { amount: '1.005' }, { amount: '1e5' }, { currency: 'XXZ' }, { type: 'TUTOR_EARNING' }]) {
      assert.equal((await entry({ type: 'EXPENSE', amount: '5', currency: 'ETB', ...bad })).status, 400, JSON.stringify(bad))
    }
  })

  it('never pays a tutor more than they are owed, even in a race', async () => {
    const tutor = await approvedTutor()
    await entry({ type: 'TUTOR_EARNING', amount: '100', currency: 'ETB', tutorProfileId: tutor.profile.id })
    const withdraw = () => api('/api/earnings/withdrawals', { as: tutor, body: { amount: '70', currency: 'ETB' } })
    const results = await Promise.all([withdraw(), withdraw(), withdraw()])
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409])

    const payout = results.find((r) => r.status === 201).data
    const pay = () => api(`/api/admin/finance/payouts/${payout.id}`, { as: admin, method: 'PATCH', body: { status: 'PAID', method: 'CBE' } })
    const paid = await Promise.all([pay(), pay()])
    assert.deepEqual(paid.map((r) => r.status).sort(), [200, 409])
    const { data } = await api('/api/earnings', { as: tutor })
    assert.equal(Number(data.balances[0].owed), 30)
    const direct = await entry({ type: 'TUTOR_PAYOUT', amount: '31', currency: 'ETB', tutorProfileId: tutor.profile.id })
    assert.equal(direct.error.code, 'INSUFFICIENT_BALANCE')
  })

  it('exports a report spreadsheets cannot be tricked by', async () => {
    assert.equal(csvCell('=HYPERLINK("http://x")'), `"'=HYPERLINK(""http://x"")"`)
    assert.equal(csvCell('-12.50'), '-12.50')
    const response = await api('/api/admin/finance/report.csv?currency=ETB', { as: admin, raw: true })
    assert.match(response.headers.get('content-type'), /text\/csv/)
    assert.match(await response.text(), /Date,Type,Amount/)
  })
})

describe('online payments', () => {
  const SECRET = 'test-secret'
  let provider
  let answer
  let client
  let requestId

  before(async () => {
    provider = createServer((req, res) => {
      res.setHeader('Content-Type', 'application/json')
      if (req.url.endsWith('/initialize')) {
        res.end(JSON.stringify({ status: 'success', data: { checkout_url: 'https://checkout.example/pay' } }))
      } else {
        const reply = answer(decodeURIComponent(req.url.split('/').pop()))
        res.statusCode = reply ? 200 : 404
        res.end(JSON.stringify(reply ? { status: 'success', data: reply } : { status: 'failed', data: null }))
      }
    }).listen(0)
    await new Promise((resolve) => provider.once('listening', resolve))
    client = await signedInUser()
    requestId = await newRequest(client)
  })
  after(() => {
    provider.close()
    delete process.env.CHAPA_SECRET_KEY
  })

  const ask = () => api(`/api/admin/tutor-requests/${requestId}/payments`, { as: admin, body: { amount: '1200.50', currency: 'ETB' } })
  const webhook = (payload, signature) => {
    const body = JSON.stringify(payload)
    return fetch(`${base}/api/payments/chapa/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-chapa-signature': signature ?? createHmac('sha256', SECRET).update(body).digest('hex') },
      body,
    })
  }
  const paymentsRecorded = () => prisma.ledgerEntry.count({ where: { requestId, type: 'CLIENT_PAYMENT' } })

  it('is off until it is configured', async () => {
    assert.equal((await ask()).error.code, 'PAYMENTS_UNAVAILABLE')
    assert.equal((await webhook({ tx_ref: 'tedor-x' })).status, 404)
  })

  it('records a payment once, and only when the provider confirms it', async () => {
    process.env.CHAPA_SECRET_KEY = SECRET
    process.env.CHAPA_API_URL = `http://127.0.0.1:${provider.address().port}`
    answer = () => null
    const intent = (await ask()).data
    const { txRef } = await prisma.paymentIntent.findUnique({ where: { id: intent.id } })
    const checkout = await api(`/api/payments/${intent.id}/checkout`, { as: client, method: 'POST' })
    assert.equal(checkout.data.checkoutUrl, 'https://checkout.example/pay')
    assert.equal((await api(`/api/payments/${intent.id}/checkout`, { as: await signedInUser(), method: 'POST' })).status, 404)

    const claim = { event: 'charge.success', status: 'success', tx_ref: txRef, amount: '1200.50', currency: 'ETB' }
    assert.equal((await webhook(claim, 'ab'.repeat(32))).status, 401, 'a forged signature is refused')
    const keyOnly = createHmac('sha256', SECRET).update(SECRET).digest('hex')
    assert.equal((await webhook(claim, keyOnly)).status, 401, 'the constant signature is not accepted')
    assert.equal((await webhook(claim)).status, 200)
    assert.equal(await paymentsRecorded(), 0, 'a signed claim alone is not proof')

    answer = (ref) => ({ status: 'success', tx_ref: ref, amount: 12, currency: 'ETB', reference: 'R1' })
    await webhook(claim)
    assert.equal(await paymentsRecorded(), 0, 'a different amount is not recorded')

    answer = (ref) => ({ status: 'success', tx_ref: ref, amount: 1200.5, currency: 'ETB', reference: 'R1' })
    await Promise.all([webhook(claim), webhook(claim), webhook(claim)])
    assert.equal(await paymentsRecorded(), 1)
    const { data } = await api(`/api/account/requests/${requestId}`, { as: client })
    assert.equal(data.paymentIntents[0].status, 'SUCCEEDED')
  })
})

describe('account recovery', () => {
  it('says plainly when email is not configured', async () => {
    assert.equal((await api('/api/auth/forgot-password', { body: { email: 'a@test.local' } })).error.code, 'EMAIL_UNAVAILABLE')
    assert.equal((await api('/api/auth/providers')).data.emailEnabled, false)
  })

  it('accepts a reset link once and signs out every device', async () => {
    const person = await signedInUser()
    const token = await createAuthToken(person.user.id, 'PASSWORD_RESET')
    const reset = () => api('/api/auth/reset-password', { body: { token, password: 'brand-new-password' } })
    const results = await Promise.all([reset(), reset()])
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400])
    assert.equal((await api('/api/auth/me', { as: person })).status, 401)
    assert.equal((await api('/api/auth/login', { body: { email: person.user.email, password: 'brand-new-password' } })).status, 200)
  })

  it('does not accept a verification link as a reset link, or an expired one', async () => {
    const person = await signedInUser()
    const wrong = await createAuthToken(person.user.id, 'EMAIL_VERIFICATION')
    assert.equal((await api('/api/auth/reset-password', { body: { token: wrong, password: 'brand-new-password' } })).status, 400)
    const old = await createAuthToken(person.user.id, 'PASSWORD_RESET')
    await prisma.authToken.updateMany({ where: { userId: person.user.id }, data: { expiresAt: new Date(0) } })
    assert.equal((await api('/api/auth/reset-password', { body: { token: old, password: 'brand-new-password' } })).status, 400)
  })
})

describe('content and contact', () => {
  it('publishes an article only when it is published', async () => {
    const body = { title: `Study tips ${unique()}`, excerpt: 'A short guide to studying well.', body: 'Plan a little time each day. '.repeat(5) }
    const { data } = await api('/api/admin/content/articles', { as: admin, body })
    assert.equal((await api(`/api/content/articles/${data.slug}`)).status, 404)
    await api(`/api/admin/content/articles/${data.id}`, { as: admin, method: 'PATCH', body: { publishedAt: new Date(Date.now() - 1000).toISOString() } })
    assert.equal((await api(`/api/content/articles/${data.slug}`)).status, 200)
  })

  it('stores a contact message and ignores bots', async () => {
    const body = { name: 'Kebede', email: 'k@test.local', topic: 'Payments', message: `Question ${unique()} about paying` }
    assert.equal((await api('/api/content/contact', { body })).status, 201)
    const bot = `Buy now ${unique()} cheap`
    assert.equal((await api('/api/content/contact', { body: { ...body, message: bot, website: 'http://spam' } })).status, 201)
    assert.equal(await prisma.contactMessage.count({ where: { message: body.message } }), 1)
    assert.equal(await prisma.contactMessage.count({ where: { message: bot } }), 0)
  })
})

describe('schema', () => {
  it('every Prisma model matches the migrated database', async () => {
    const models = Object.keys(prisma).filter((key) => /^[a-z]/.test(key) && typeof prisma[key]?.findFirst === 'function')
    assert.ok(models.length >= 20)
    for (const model of models) await prisma[model].findFirst()
  })
})
