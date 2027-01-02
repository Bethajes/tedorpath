import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { ButtonLink, LoadState } from '@/components/common'
import { Container, PageShell } from '@/components/layout/PageShell'
import { cn } from '@/lib/cn'

import { useProgress } from './progress'
import type { LessonCard, Progress } from './types'
import { useCatalog } from './useCatalog'

/** Points, streak and the last seven days. */
function ProgressPanel({ progress, signedIn }: { progress: Progress | null; signedIn: boolean }) {
  if (!signedIn) {
    return (
      <div className="rounded-2xl bg-ink-950 p-6 text-white">
        <p className="text-lg font-semibold">Keep your progress</p>
        <p className="mt-1.5 text-ink-300">A free account saves your lessons and results, and brings back the questions you got wrong.</p>
        <ButtonLink to="/register" variant="accent" className="mt-4">Create a free account</ButtonLink>
      </div>
    )
  }
  if (!progress) return <div className="min-h-52 rounded-2xl bg-ink-950" aria-busy="true" />
  const highest = Math.max(progress.goal, ...progress.week.map((day) => day.xp))
  return (
    <div className="rounded-2xl bg-ink-950 p-6 text-white">
      <dl className="grid grid-cols-3 gap-3">
        {[[progress.streak, progress.streak === 1 ? 'day in a row' : 'days in a row'], [progress.todayXp, `of ${progress.goal} points today`], [progress.xp, 'points in all']].map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-sm text-ink-300">{label}</dt>
            <dd className="text-3xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex h-20 items-end gap-2" role="img" aria-label={`Points in the last seven days: ${progress.week.map((day) => day.xp).join(', ')}`}>
        {progress.week.map((day) => (
          <div key={day.day} className="flex h-full flex-1 flex-col justify-end gap-1.5 text-center">
            <div className={cn('rounded-sm', day.xp >= progress.goal ? 'bg-accent-500' : day.xp ? 'bg-brand-500' : 'bg-ink-700')} style={{ height: `${Math.max(6, (day.xp / highest) * 100)}%` }} />
            <span className="text-xs text-ink-300">{new Date(`${day.day}T12:00:00Z`).toLocaleDateString('en', { weekday: 'narrow', timeZone: 'UTC' })}</span>
          </div>
        ))}
      </div>
      {progress.reviewDue ? (
        <ButtonLink to="/learn/review" variant="accent" className="mt-5 w-full">
          Review {progress.reviewDue} {progress.reviewDue === 1 ? 'question' : 'questions'}
        </ButtonLink>
      ) : null}
    </div>
  )
}

function LessonRow({ lesson, number, score, isNext, last }: { lesson: LessonCard; number: number; score?: number; isNext: boolean; last: boolean }) {
  const done = score !== undefined
  return (
    <li className="relative flex gap-4 pb-3">
      {/* The path that joins one lesson to the next. */}
      {!last ? <span aria-hidden="true" className={cn('absolute top-10 bottom-0 left-5 w-0.5 -translate-x-1/2', done ? 'bg-emerald-600' : 'bg-ink-200')} /> : null}
      <span aria-hidden="true" className={cn('relative z-10 mt-3 grid size-10 shrink-0 place-items-center rounded-full border-2 font-semibold tabular-nums', done ? 'border-emerald-600 bg-emerald-600 text-white' : isNext ? 'border-accent-500 bg-accent-500 text-ink-950' : 'border-ink-300 bg-white text-ink-700')}>
        {done ? '✓' : number}
      </span>
      <Link to={`/learn/${lesson.slug}`} className={cn('min-w-0 flex-1 rounded-xl border bg-white p-4 transition-colors hover:border-brand-400', isNext ? 'border-accent-500' : 'border-ink-200')}>
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-lg font-semibold text-ink-900">{lesson.title}</span>
          {done ? <span className="text-sm font-medium text-emerald-800">Best score {score}%</span> : isNext ? <span className="text-sm font-medium text-accent-800">Next lesson</span> : null}
        </span>
        <span className="mt-0.5 block text-sm font-medium text-brand-700">{lesson.grammar}</span>
        <span className="mt-1 block text-ink-600">{lesson.goal}</span>
      </Link>
    </li>
  )
}

export function LearnPage() {
  const { data, loading, error, reload } = useCatalog()
  const { progress, signedIn, known } = useProgress()
  const { hash } = useLocation()
  const [picked, setPicked] = useState<string | null>(null)

  const scores = progress?.lessons ?? {}
  const wanted = hash.slice(1).toUpperCase()
  const next = data?.lessons.find((lesson) => scores[lesson.slug] === undefined)
  const level = data?.levels.find((item) => item.id === (picked ?? wanted)) ?? data?.levels.find((item) => item.id === next?.level) ?? data?.levels[0]
  const lessons = data?.lessons.filter((lesson) => lesson.level === level?.id) ?? []
  // The first unfinished lesson of this level, not of the whole course.
  const nextHere = lessons.find((lesson) => scores[lesson.slug] === undefined)?.slug

  return (
    <PageShell>
      <Container>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            <h1 className="text-4xl font-bold tracking-[-0.02em] sm:text-5xl">Learn English</h1>
            <p className="mt-4 max-w-2xl text-lg text-ink-700">
              Free lessons from your first sentence to university essays. Each one has a short explanation, a video, new words, exercises marked at once, and speaking and writing practice.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink to="/exams/level-test">Find my level</ButtonLink>
              <ButtonLink to="/learn/practice" variant="outline">Play practice games</ButtonLink>
            </div>
          </div>
          {known ? <ProgressPanel progress={progress} signedIn={signedIn} /> : <div className="min-h-52 rounded-2xl bg-ink-950" aria-busy="true" />}
        </div>

        <LoadState loading={loading} error={error} onRetry={reload}>
          <section aria-labelledby="course" className="mt-12">
            <h2 id="course" className="text-2xl font-bold">The course</h2>
            <div className="-mx-5 mt-4 overflow-x-auto px-5 sm:mx-0 sm:px-0">
              <div role="group" aria-label="Level" className="flex gap-2">
                {data?.levels.map((item) => {
                  const own = data.lessons.filter((lesson) => lesson.level === item.id)
                  const finished = own.filter((lesson) => scores[lesson.slug] !== undefined).length
                  const on = item.id === level?.id
                  return (
                    <button key={item.id} type="button" aria-pressed={on} onClick={() => setPicked(item.id)} className={cn('min-w-40 rounded-xl border-2 px-4 py-3 text-left transition-colors', on ? 'border-brand-600 bg-brand-50' : 'border-ink-200 bg-white hover:border-brand-300')}>
                      <span className="block font-semibold text-ink-900">{item.id} · {item.name}</span>
                      <span className="text-sm text-ink-600">{finished} of {own.length} done</span>
                    </button>
                  )
                })}
              </div>
            </div>
            <p className="mt-4 text-ink-700">{level?.text}</p>
            <ol className="mt-4 max-w-3xl">
              {lessons.map((lesson, index) => (
                <LessonRow key={lesson.slug} lesson={lesson} number={index + 1} score={scores[lesson.slug]} isNext={lesson.slug === nextHere} last={index === lessons.length - 1} />
              ))}
            </ol>
          </section>

          <section aria-labelledby="test-yourself" className="mt-12 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-brand-50 p-6 sm:p-8">
            <div>
              <h2 id="test-yourself" className="text-2xl font-bold">Ready to test yourself?</h2>
              <p className="mt-1.5 max-w-xl text-ink-700">Timed practice for Grade 6, 8 and 12, SAT, IELTS, TOEFL and the Duolingo English Test.</p>
            </div>
            <ButtonLink to="/exams">See all exams</ButtonLink>
          </section>
        </LoadState>
      </Container>
    </PageShell>
  )
}
