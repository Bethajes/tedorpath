import { Router } from 'express'
import { z } from 'zod'

import { handle, notFound, parse } from '../../lib/http.js'
import { prisma } from '../../lib/prisma.js'
import { optionalAuth, requireAuth } from '../auth/middleware.js'

import { EXAMS, GROUPS } from './content/exams.js'
import {
  GAME_POOL, LESSONS, LESSON_QUESTIONS, LEVELS, buildPaper, examSummary, findExam, findLesson, markPaper, withoutAnswers,
} from './questions.js'

/**
 * The learning centre: English lessons, practice and exam simulations.
 *
 * Lessons and papers come from memory and need no account or database. Saving
 * progress needs an account. Points are for the learner's own motivation, so
 * nothing here compares people or shows one learner's results to another.
 */
export const learningRouter = Router()

/** The content changes only with a release, so browsers may keep it for an hour. */
const keep = (_req, res, next) => {
  res.set('Cache-Control', 'public, max-age=3600')
  next()
}

const catalog = {
  levels: LEVELS,
  lessons: LESSONS.map(({ slug, level, title, grammar, goal }) => ({ slug, level, title, grammar, goal })),
  groups: GROUPS,
  exams: EXAMS.map(examSummary),
}

learningRouter.get('/catalog', keep, handle(() => catalog))
learningRouter.get('/games', keep, handle(() => GAME_POOL))

const lessonOr404 = (slug) => {
  const lesson = findLesson(slug)
  if (!lesson) throw notFound('Lesson')
  return lesson
}
const examOr404 = (slug) => {
  const exam = findExam(slug)
  if (!exam) throw notFound('Exam')
  return exam
}

// Headers are set only once the record is known to exist, so a 404 is not kept.
learningRouter.get('/lessons/:slug', handle((req, res) => {
  const lesson = lessonOr404(req.params.slug)
  res.set('Cache-Control', 'public, max-age=3600')
  return lesson
}))

const seedField = z.coerce.number().int().min(1).max(2_147_483_647)

learningRouter.get('/exams/:slug', handle((req, res) => {
  const exam = examOr404(req.params.slug)
  const { seed } = parse(z.object({ seed: seedField }), req.query)
  res.set('Cache-Control', 'public, max-age=3600')
  return { ...examSummary(exam), seed, paper: withoutAnswers(buildPaper(exam, seed)) }
}))

// --- Progress -----------------------------------------------------------------

const DAY_MS = 86_400_000
const DEFAULT_ZONE = 'Africa/Addis_Ababa'
const DAILY_GOAL = 50
/** Days until a question comes back, by how often it has been answered correctly. */
const GAPS = [0, 1, 3, 7, 21]

/** Today's date where the learner lives, as the UTC midnight a DATE column uses. */
function today(user) {
  const format = (timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date())
  let date
  try {
    date = format(user.timezone || DEFAULT_ZONE)
  } catch {
    date = format(DEFAULT_ZONE)
  }
  return new Date(`${date}T00:00:00Z`)
}

async function addPoints(user, xp) {
  if (xp <= 0) return
  const day = today(user)
  await prisma.learningDay.upsert({
    where: { userId_day: { userId: user.id, day } },
    create: { userId: user.id, day, xp },
    update: { xp: { increment: xp } },
  })
}

/** Days in a row up to today. Today may still be empty without ending it. */
export function streakOf(days, now) {
  const active = new Set(days.map((day) => day.getTime()))
  let cursor = now.getTime()
  if (!active.has(cursor)) cursor -= DAY_MS
  let streak = 0
  while (active.has(cursor)) {
    streak += 1
    cursor -= DAY_MS
  }
  return streak
}

async function progressOf(user) {
  const now = today(user)
  const userId = user.id
  const [days, total, lessons, attempts, due] = await Promise.all([
    prisma.learningDay.findMany({ where: { userId }, orderBy: { day: 'desc' }, take: 400 }),
    prisma.learningDay.aggregate({ where: { userId }, _sum: { xp: true } }),
    prisma.lessonProgress.findMany({ where: { userId }, select: { lessonSlug: true, bestScore: true } }),
    prisma.examAttempt.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 20, select: { id: true, examSlug: true, score: true, total: true, createdAt: true } }),
    prisma.reviewItem.count({ where: { userId, dueAt: { lte: new Date() } } }),
  ])
  const xpOn = new Map(days.map((row) => [row.day.getTime(), row.xp]))
  return {
    xp: total._sum.xp ?? 0,
    todayXp: xpOn.get(now.getTime()) ?? 0,
    goal: DAILY_GOAL,
    streak: streakOf(days.map((row) => row.day), now),
    week: Array.from({ length: 7 }, (_, index) => {
      const day = new Date(now.getTime() - (6 - index) * DAY_MS)
      return { day: day.toISOString().slice(0, 10), xp: xpOn.get(day.getTime()) ?? 0 }
    }),
    lessons: Object.fromEntries(lessons.map((row) => [row.lessonSlug, row.bestScore])),
    attempts: attempts.map((row) => ({ ...row, title: findExam(row.examSlug)?.title ?? row.examSlug })),
    reviewDue: due,
  }
}

learningRouter.get('/me', requireAuth, handle((req) => progressOf(req.user)))

/** Moves answered questions through the review queue. */
async function recordAnswers(userId, { missed, known }) {
  const wrong = [...new Set(missed)].filter((id) => LESSON_QUESTIONS.has(id))
  const right = [...new Set(known)].filter((id) => LESSON_QUESTIONS.has(id) && !wrong.includes(id))
  const waiting = await prisma.reviewItem.findMany({ where: { userId, questionId: { in: right } } })
  await prisma.$transaction([
    ...wrong.map((questionId) =>
      prisma.reviewItem.upsert({
        where: { userId_questionId: { userId, questionId } },
        create: { userId, questionId, dueAt: new Date() },
        update: { box: 0, dueAt: new Date() },
      })),
    ...waiting.map(({ questionId, box }) => {
      const where = { userId_questionId: { userId, questionId } }
      const next = box + 1
      return next >= GAPS.length
        ? prisma.reviewItem.delete({ where })
        : prisma.reviewItem.update({ where, data: { box: next, dueAt: new Date(Date.now() + GAPS[next] * DAY_MS) } })
    }),
  ])
}

const ids = z.array(z.string().max(40)).max(40).default([])

learningRouter.post('/lessons/:slug/complete', requireAuth, handle(async (req) => {
  const lesson = lessonOr404(req.params.slug)
  const body = parse(z.object({ score: z.number().int().min(0).max(100), missed: ids, known: ids }), req.body)
  const key = { userId_lessonSlug: { userId: req.user.id, lessonSlug: lesson.slug } }
  const before = await prisma.lessonProgress.findUnique({ where: key })
  const bestScore = Math.max(before?.bestScore ?? 0, body.score)
  await prisma.lessonProgress.upsert({
    where: key,
    create: { userId: req.user.id, lessonSlug: lesson.slug, bestScore },
    update: { bestScore, completions: { increment: 1 } },
  })
  await recordAnswers(req.user.id, body)
  // Full points once. Repeating still earns a little.
  const earned = before ? 5 : 20 + Math.round(body.score / 5)
  await addPoints(req.user, earned)
  return { earned, progress: await progressOf(req.user) }
}))

learningRouter.get('/review', requireAuth, handle(async (req) => {
  const rows = await prisma.reviewItem.findMany({
    where: { userId: req.user.id, dueAt: { lte: new Date() } }, orderBy: { dueAt: 'asc' }, take: 15,
  })
  return rows.map((row) => LESSON_QUESTIONS.get(row.questionId)).filter(Boolean)
}))

learningRouter.post('/review', requireAuth, handle(async (req) => {
  const body = parse(z.object({ missed: ids, known: ids }), req.body)
  await recordAnswers(req.user.id, body)
  const earned = Math.min(body.known.length, 15) * 2
  await addPoints(req.user, earned)
  return { earned, progress: await progressOf(req.user) }
}))

learningRouter.post('/games', requireAuth, handle(async (req) => {
  const { score } = parse(z.object({ score: z.number().int().min(0).max(200) }), req.body)
  const earned = Math.min(score, 20)
  await addPoints(req.user, earned)
  return { earned, progress: await progressOf(req.user) }
}))

/** Marks a paper. Anyone can take one; only a signed-in learner's result is kept. */
learningRouter.post('/exams/:slug/attempts', optionalAuth, handle(async (req) => {
  const exam = examOr404(req.params.slug)
  const body = parse(
    z.object({
      seed: seedField,
      seconds: z.number().int().min(0).max(86_400),
      answers: z.record(z.string().max(60), z.string().max(400)).refine((value) => Object.keys(value).length <= 200, 'Too many answers.'),
    }),
    req.body,
  )
  const result = markPaper(buildPaper(exam, body.seed), body.answers)
  let earned = 0
  const answered = Object.values(body.answers).some((value) => value.trim())
  if (req.user && answered) {
    await prisma.examAttempt.create({
      data: { userId: req.user.id, examSlug: exam.slug, score: result.score, total: result.total, seconds: body.seconds },
    })
    earned = 10 + Math.round((result.percent ?? 0) / 2.5)
    await addPoints(req.user, earned)
  }
  return { ...result, earned, saved: Boolean(req.user && answered) }
}))
