import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { createApp } from '../src/app.js'
import { closePrisma, prisma } from '../src/lib/prisma.js'
import { EXAMS } from '../src/modules/learning/content/exams.js'
import { streakOf } from '../src/modules/learning/index.js'
import { LESSONS, buildPaper, isCorrect, markPaper, withoutAnswers } from '../src/modules/learning/questions.js'
import { signedInUser } from './helpers/session.mjs'

let server
let base
const users = []

async function call(method, path, { cookie, body } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: { ...(cookie && { cookie }), ...(body && { 'content-type': 'application/json' }) },
    ...(body && { body: JSON.stringify(body) }),
  })
  return { status: response.status, headers: response.headers, ...(await response.json()) }
}
async function learner(overrides) {
  const person = await signedInUser(overrides)
  users.push(person.user.id)
  return person
}
const questionsOf = (paper) => paper.flatMap((section) => section.parts.flatMap((part) => part.questions))
const perfect = (paper) => Object.fromEntries(questionsOf(paper).filter((q) => q.answers).map((q) => [q.id, q.answers[0]]))

before(async () => {
  await new Promise((resolve) => (server = createApp().listen(0, '127.0.0.1', resolve)))
  base = `http://127.0.0.1:${server.address().port}`
})
after(async () => {
  await prisma.user.deleteMany({ where: { id: { in: users } } })
  server.close()
  await closePrisma()
})

test('every lesson is complete and every exercise can be answered', () => {
  assert.equal(LESSONS.length, 24)
  for (const lesson of LESSONS) {
    assert.match(lesson.video.id, /^[\w-]{11}$/, lesson.slug)
    assert.equal(lesson.words.length, 8, lesson.slug)
    assert.ok(lesson.practise.length >= 10, lesson.slug)
    for (const q of lesson.practise) {
      assert.ok(isCorrect(q, q.answers[0]), `${lesson.slug}: ${q.q}`)
      if (q.type !== 'choice') continue
      assert.equal(new Set(q.options).size, 4, q.q)
      assert.equal(q.options.filter((option) => isCorrect(q, option)).length, 1, q.q)
    }
  }
})

test('every exam builds a fair paper for any seed', () => {
  for (const exam of EXAMS) {
    for (let seed = 1; seed < 400; seed += 1) {
      const paper = buildPaper(exam, seed * 7_919)
      const questions = questionsOf(paper)
      assert.equal(new Set(questions.map((q) => q.id)).size, questions.length, `${exam.slug} repeats an id`)
      for (const q of questions.filter((item) => item.type === 'choice')) {
        assert.equal(new Set(q.options).size, q.options.length, `${exam.slug}: ${q.q}`)
        assert.equal(q.options.filter((option) => isCorrect(q, option)).length, 1, `${exam.slug}: ${q.q}`)
        assert.doesNotMatch([q.q, ...q.options, q.why].join(' '), /NaN|undefined|Infinity/, exam.slug)
      }
      const marked = markPaper(paper, perfect(paper))
      assert.equal(marked.score, marked.total, exam.slug)
      assert.equal(markPaper(paper, {}).score, 0)
    }
    assert.deepEqual(buildPaper(exam, 42), buildPaper(exam, 42), 'the same seed gives the same paper')
  }
})

test('typed answers ignore capitals, punctuation and apostrophe style, and nothing else', () => {
  const q = { type: 'text', answers: ['don’t live', '2,600', '6.30'] }
  for (const ok of ["Don't live", ' don’t  live. ', '2,600', '6.30']) assert.ok(isCorrect(q, ok), ok)
  for (const no of ['', '   ', 'dont live', "doesn't live", '630']) assert.ok(!isCorrect(q, no), no)
})

test('papers are sent without answers, and marking happens on the server', async () => {
  for (const exam of EXAMS) {
    const { data, status } = await call('GET', `/api/learning/exams/${exam.slug}?seed=77`)
    assert.equal(status, 200)
    assert.doesNotMatch(JSON.stringify(data.paper), /"(answers|why|model|right)":/, exam.slug)
    assert.deepEqual(data.paper, JSON.parse(JSON.stringify(withoutAnswers(buildPaper(exam, 77)))))
  }
  const exam = EXAMS.find((item) => item.slug === 'grade-6-mathematics')
  const answers = perfect(buildPaper(exam, 77))
  const guest = await call('POST', `/api/learning/exams/${exam.slug}/attempts`, { body: { seed: 77, seconds: 60, answers } })
  assert.equal(guest.data.percent, 100)
  assert.equal(guest.data.saved, false)
  assert.ok(questionsOf(guest.data.sections)[0].why)
  const other = await call('POST', `/api/learning/exams/${exam.slug}/attempts`, { body: { seed: 78, seconds: 60, answers } })
  assert.ok(other.data.percent < 100, 'answers to one paper do not fit another')
})

test('bad requests are refused', async () => {
  assert.equal((await call('GET', '/api/learning/lessons/nope')).status, 404)
  assert.equal((await call('GET', '/api/learning/exams/nope?seed=1')).status, 404)
  assert.equal((await call('GET', '/api/learning/exams/sat')).status, 400)
  assert.equal((await call('GET', '/api/learning/me')).status, 401)
  assert.equal((await call('POST', '/api/learning/games', { body: { score: 5 } })).status, 401)
  const answers = Object.fromEntries(Array.from({ length: 201 }, (_, i) => [`q${i}`, 'x']))
  assert.equal((await call('POST', '/api/learning/exams/sat/attempts', { body: { seed: 1, seconds: 1, answers } })).status, 400)
})

test('finishing a lesson saves the best score, points and mistakes for that learner only', async () => {
  const [a, b] = [await learner(), await learner()]
  const lesson = LESSONS[0]
  const [first, second] = lesson.practise
  const path = `/api/learning/lessons/${lesson.slug}/complete`
  const done = await call('POST', path, { cookie: a.cookie, body: { score: 80, missed: [first.id, 'not-a-question'], known: [second.id] } })
  assert.equal(done.data.earned, 36)
  assert.deepEqual(done.data.progress.lessons, { [lesson.slug]: 80 })
  assert.equal(done.data.progress.streak, 1)
  assert.equal(done.data.progress.reviewDue, 1)

  const again = await call('POST', path, { cookie: a.cookie, body: { score: 40, missed: [], known: [] } })
  assert.equal(again.data.progress.lessons[lesson.slug], 80, 'a worse try does not lower the best score')
  assert.equal(again.data.earned, 5)

  const review = await call('GET', '/api/learning/review', { cookie: a.cookie })
  assert.deepEqual(review.data.map((q) => q.id), [first.id])
  assert.equal(review.data[0].lesson, lesson.slug)
  const reviewed = await call('POST', '/api/learning/review', { cookie: a.cookie, body: { missed: [], known: [first.id] } })
  assert.equal(reviewed.data.progress.reviewDue, 0)
  const item = await prisma.reviewItem.findFirst({ where: { userId: a.user.id } })
  assert.ok(item.dueAt.getTime() > Date.now() + 20 * 3_600_000, 'it comes back tomorrow')

  const other = await call('GET', '/api/learning/me', { cookie: b.cookie })
  assert.equal(other.data.xp, 0)
  assert.deepEqual(other.data.lessons, {})
})

test('exam results are saved for a signed-in learner, and an empty paper is not', async () => {
  const { cookie } = await learner()
  const exam = EXAMS.find((item) => item.slug === 'grade-12-physics')
  const path = `/api/learning/exams/${exam.slug}/attempts`
  const empty = await call('POST', path, { cookie, body: { seed: 5, seconds: 3, answers: {} } })
  assert.equal(empty.data.saved, false)
  const full = await call('POST', path, { cookie, body: { seed: 5, seconds: 300, answers: perfect(buildPaper(exam, 5)) } })
  assert.equal(full.data.saved, true)
  const { data } = await call('GET', '/api/learning/me', { cookie })
  assert.equal(data.attempts.length, 1)
  assert.equal(data.attempts[0].score, data.attempts[0].total)
  assert.equal(data.todayXp, full.data.earned)
})

test('a streak survives until the end of the next day', () => {
  const day = (n) => new Date(Date.UTC(2027, 0, n))
  assert.equal(streakOf([day(2), day(1)], day(2)), 2)
  assert.equal(streakOf([day(2), day(1)], day(3)), 2)
  assert.equal(streakOf([day(2), day(1)], day(4)), 0)
  assert.equal(streakOf([day(4), day(2)], day(4)), 1)
  assert.equal(streakOf([], day(4)), 0)
})

test('lessons and exams have their own search pages and are in the sitemap', async () => {
  for (const [path, words] of [['/learn', /Learn English/], ['/learn/yesterday', /Past simple/], ['/exams/grade-8-mathematics', /Grade 8 Mathematics/], ['/exams/ielts', /IELTS/]]) {
    const { data } = await call('GET', `/api/public/page?path=${path}`)
    assert.equal(data.status, 200)
    assert.equal(data.index, true)
    assert.match(data.title, words)
    assert.ok(data.description.length > 60 && data.description.length <= 190, path)
  }
  assert.equal((await call('GET', '/api/public/page?path=/learn/nope')).data.status, 404)
  const sitemap = await (await fetch(`${base}/sitemap.xml`)).text()
  for (const path of ['/learn/yesterday', '/exams/sat', '/learn/practice']) assert.ok(sitemap.includes(`${path}</loc>`), path)
})
