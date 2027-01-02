import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'

import { ButtonLink, EmptyState, LoadState } from '@/components/common'
import { Container, PageShell } from '@/components/layout/PageShell'
import { Alert, Button } from '@/components/ui'
import { useAuth } from '@/features/auth/useAuth'
import { getJson, postJson } from '@/lib/api'
import { cn } from '@/lib/cn'
import { describeError } from '@/lib/errors'
import { formatDate } from '@/lib/formatDate'

import { readLocal, writeLocal } from './local'
import { refreshProgress, useProgress } from './progress'
import { Listen, QuestionInput, Verdict } from './QuestionInput'
import { clock } from './clock'
import { SpeakingTask, WritingTask } from './Tasks'
import type { ExamInfo, ExamPaper, ExamResult, Part, Question } from './types'
import { useCatalog } from './useCatalog'

const isScored = (question: Question) => question.type !== 'write' && question.type !== 'speak'
const contents = (exam: ExamInfo) => `${exam.questions} questions${exam.tasks ? ` and ${exam.tasks} writing and speaking tasks` : ''}`

// --- The list -------------------------------------------------------------------

export function ExamsPage() {
  const { data, loading, error, reload } = useCatalog()
  const { progress } = useProgress()
  const { hash } = useLocation()
  // The groups arrive after the page does, so a link to one has to wait for them.
  useEffect(() => {
    if (data && hash) document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [data, hash])
  const best = new Map<string, number>()
  for (const attempt of progress?.attempts ?? []) {
    best.set(attempt.examSlug, Math.max(best.get(attempt.examSlug) ?? 0, Math.round((attempt.score / attempt.total) * 100)))
  }
  return (
    <PageShell>
      <Container className="max-w-6xl">
        <h1 className="text-4xl font-bold tracking-[-0.02em] sm:text-5xl">Practice exams</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-700">Timed papers, marked the moment you finish, with every answer explained. Most papers change each time you take them. They are free and need no account.</p>
        <LoadState loading={loading} error={error} onRetry={reload}>
          <nav aria-label="Exam groups" className="mt-7 flex flex-wrap gap-2">
            {data?.groups.map((group) => <a key={group.id} href={`#${group.id}`} className="rounded-full border border-ink-300 px-4 py-2 font-medium text-ink-800 hover:border-brand-500 hover:text-brand-800">{group.title}</a>)}
          </nav>
          {data?.groups.map((group) => {
            const exams = data.exams.filter((exam) => exam.group === group.id)
            const streams = [...new Set(exams.map((exam) => exam.stream))]
            return (
              <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`} className="mt-12">
                <h2 id={`${group.id}-title`} className="text-2xl font-bold">{group.title}</h2>
                <p className="mt-1 text-ink-600">{group.text}</p>
                {streams.map((stream) => (
                  <div key={stream ?? 'all'}>
                    {stream ? <h3 className="mt-5 font-semibold text-ink-700">{stream}</h3> : null}
                    <ul className="mt-3 grid gap-3 md:grid-cols-2">
                      {exams.filter((exam) => exam.stream === stream).map((exam) => (
                        <li key={exam.slug}>
                          <Link to={`/exams/${exam.slug}`} className="flex h-full flex-col rounded-xl border border-ink-200 bg-white p-5 transition-colors hover:border-brand-400">
                            <span className="text-lg font-semibold text-ink-900">{exam.title}</span>
                            <span className="mt-1 flex-1 text-ink-600">{exam.summary}</span>
                            <span className="mt-3 text-sm font-medium text-ink-700">{contents(exam)} · {exam.minutes} minutes{best.has(exam.slug) ? ` · recent best ${best.get(exam.slug)}%` : ''}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            )
          })}
          {progress?.attempts.length ? (
            <section aria-labelledby="results" className="mt-14">
              <h2 id="results" className="text-2xl font-bold">Your latest results</h2>
              <ul className="mt-3 divide-y divide-ink-200 rounded-xl border border-ink-200">
                {progress.attempts.slice(0, 8).map((attempt) => (
                  <li key={attempt.id} className="flex flex-wrap justify-between gap-2 px-5 py-3.5">
                    <Link to={`/exams/${attempt.examSlug}`} className="font-medium text-brand-700 underline underline-offset-4">{attempt.title}</Link>
                    <span className="text-ink-700 tabular-nums">{attempt.score} of {attempt.total} · {formatDate(attempt.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </LoadState>
      </Container>
    </PageShell>
  )
}

// --- Taking one -----------------------------------------------------------------

/** Saved after every change, so a closed tab or a dead battery does not lose the exam. */
interface Attempt { seed: number; section: number; endsAt: number; startedAt: number; answers: Record<string, string>; flags: string[] }

const newSeed = () => 1 + Math.floor(Math.random() * 2_000_000_000)

/** Questions about a text or recording stay together. Others get a page each. */
function pagesOf(parts: Part[]) {
  return parts.flatMap((part) => (part.passage || part.audio ? [{ part, questions: part.questions }] : part.questions.map((question) => ({ part, questions: [question] }))))
}

function Runner({ exam, attempt, onChange, onFinish }: { exam: ExamPaper; attempt: Attempt; onChange: (attempt: Attempt) => void; onFinish: (attempt: Attempt) => void }) {
  const section = exam.paper[attempt.section]
  const pages = useMemo(() => pagesOf(section?.parts ?? []), [section])
  const [page, setPage] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const top = useRef<HTMLDivElement>(null)
  const left = Math.ceil((attempt.endsAt - now) / 1000)
  const isLast = attempt.section === exam.paper.length - 1

  const nextSection = useCallback(() => {
    if (isLast) return onFinish(attempt)
    const following = exam.paper[attempt.section + 1]
    setPage(0)
    setConfirming(false)
    setNow(Date.now())
    top.current?.scrollIntoView?.({ block: 'start' })
    onChange({ ...attempt, section: attempt.section + 1, endsAt: Date.now() + (following?.minutes ?? 1) * 60_000 })
  }, [attempt, exam.paper, isLast, onChange, onFinish])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [])
  // Time is up: move on exactly once for this section.
  const expired = useRef(-1)
  useEffect(() => {
    if (left > 0 || expired.current === attempt.section) return
    expired.current = attempt.section
    nextSection()
  }, [left, attempt.section, nextSection])

  const open = (index: number) => {
    setPage(index)
    setConfirming(false)
    top.current?.scrollIntoView?.({ block: 'start' })
  }

  const current = pages[page]
  if (!section || !current) return null
  const numbered = pages.flatMap((item, index) => item.questions.map((question) => ({ question, page: index })))
  const numberOf = new Map(numbered.map(({ question }, index) => [question.id, index + 1]))
  const answer = (id: string, value: string) => onChange({ ...attempt, answers: { ...attempt.answers, [id]: value } })
  const empty = numbered.filter(({ question }) => question.type !== 'speak' && !attempt.answers[question.id]?.trim()).length
  const split = Boolean(current.part.passage)

  return (
    <div ref={top} className="scroll-mt-4">
      <div className="sticky top-0 z-30 -mx-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-ink-200 bg-white px-5 py-3 sm:mx-0 sm:px-0">
        <p className="font-semibold text-ink-900">{section.title}{exam.paper.length > 1 ? <span className="font-normal text-ink-600"> · part {attempt.section + 1} of {exam.paper.length}</span> : null}</p>
        <p role="timer" aria-label="Time left" className={cn('text-xl font-bold tabular-nums', left <= 60 ? 'text-red-700' : 'text-ink-900')}>{clock(left)}</p>
      </div>

      <div className={cn('mt-6 grid gap-8', split && 'lg:grid-cols-2')}>
        {current.part.passage ? (
          <article className="rounded-2xl bg-ink-50 p-5 sm:p-6 lg:sticky lg:top-20 lg:max-h-[75vh] lg:overflow-y-auto">
            {current.part.passage.title ? <h2 className="mb-3 text-xl font-semibold">{current.part.passage.title}</h2> : null}
            <p className="whitespace-pre-line text-ink-900">{current.part.passage.text}</p>
          </article>
        ) : null}
        <div className="space-y-10">
          {current.part.title ? <p className="text-lg font-semibold text-ink-900">{current.part.title}</p> : null}
          {current.part.audio ? (
            <div className="rounded-2xl bg-ink-50 p-5">
              <p className="mb-3 text-ink-700">Read the questions first, then listen. In the real exam you usually hear it once. Here you may listen twice.</p>
              <Listen key={`${attempt.section}-${page}`} lines={current.part.audio} limit={2} label="Play the recording" />
            </div>
          ) : null}
          {current.questions.map((question) => {
            const value = attempt.answers[question.id] ?? ''
            const flagged = attempt.flags.includes(question.id)
            return (
              <div key={question.id}>
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-ink-600">{isScored(question) ? 'Question' : 'Task'} {numberOf.get(question.id)}</span>
                  <button type="button" aria-pressed={flagged} className={cn('min-h-9 rounded-lg px-2.5 font-medium', flagged ? 'bg-accent-100 text-accent-900' : 'text-ink-600 hover:bg-ink-100')} onClick={() => onChange({ ...attempt, flags: flagged ? attempt.flags.filter((id) => id !== question.id) : [...attempt.flags, question.id] })}>
                    {flagged ? 'Marked for later' : 'Mark for later'}
                  </button>
                </div>
                {question.type === 'write' ? <WritingTask question={question} value={value} onChange={(next) => answer(question.id, next)} /> : question.type === 'speak' ? (
                  <>
                    {question.say ? <div className="mb-4"><Listen lines={[['A', question.say]]} limit={2} /></div> : null}
                    <SpeakingTask question={question} />
                  </>
                ) : <QuestionInput question={question} value={value} onChange={(next) => answer(question.id, next)} playLimit={3} onSubmit={() => page < pages.length - 1 && open(page + 1)} />}
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button variant="outline" size="lg" disabled={page === 0} onClick={() => open(page - 1)}>Back</Button>
        {page < pages.length - 1 ? <Button size="lg" onClick={() => open(page + 1)}>Next</Button> : <Button size="lg" variant="accent" onClick={() => (empty ? setConfirming(true) : nextSection())}>{isLast ? 'Finish the exam' : 'Finish this part'}</Button>}
      </div>
      {confirming ? (
        <Alert className="mt-4">
          <p>{empty} {empty === 1 ? 'question has' : 'questions have'} no answer. {isLast ? 'You cannot change answers after you finish.' : 'You cannot come back to this part.'}</p>
          <div className="mt-3 flex gap-2"><Button size="sm" onClick={nextSection}>Finish anyway</Button><Button size="sm" variant="outline" onClick={() => setConfirming(false)}>Keep working</Button></div>
        </Alert>
      ) : null}

      <nav aria-label="Questions" className="mt-8 border-t border-ink-200 pt-5">
        <ol className="flex flex-wrap gap-2">
          {numbered.map(({ question, page: at }, index) => {
            const filled = Boolean(attempt.answers[question.id]?.trim())
            const flagged = attempt.flags.includes(question.id)
            return (
              <li key={question.id}>
                <button type="button" aria-current={at === page ? 'true' : undefined} aria-label={`Question ${index + 1}${filled ? ', answered' : ''}${flagged ? ', marked for later' : ''}`} onClick={() => open(at)} className={cn('size-10 rounded-lg border-2 text-sm font-semibold tabular-nums', flagged ? 'border-accent-500 bg-accent-100 text-accent-900' : filled ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-300 text-ink-700', at === page && 'outline-2 outline-offset-2 outline-ink-900')}>
                  {index + 1}
                </button>
              </li>
            )
          })}
        </ol>
        {page < pages.length - 1 ? <button type="button" className="mt-4 font-medium text-brand-700 underline underline-offset-4" onClick={() => (empty ? setConfirming(true) : nextSection())}>{isLast ? 'Finish the exam now' : 'Finish this part now'}</button> : null}
      </nav>
    </div>
  )
}

// --- After it -------------------------------------------------------------------

const LEVELS = ['A1', 'A2', 'B1', 'B2']
/** The first level where fewer than four of five answers were right. */
const levelFrom = (result: ExamResult) => LEVELS[result.sections.findIndex((section) => section.score < 4)] ?? null

function Results({ exam, result, answers, onAgain }: { exam: ExamInfo; result: ExamResult; answers: Record<string, string>; onAgain: () => void }) {
  const { status } = useAuth()
  const [onlyWrong, setOnlyWrong] = useState(true)
  const level = exam.slug === 'level-test' ? levelFrom(result) : null
  const scored = result.sections.filter((section) => section.total > 0)
  const wrong = result.total - result.score
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-[-0.02em]">{exam.title}: your result</h1>
      <p className="mt-5 text-7xl font-bold text-ink-900 tabular-nums">{result.percent}%</p>
      <p className="mt-2 text-lg text-ink-700">{result.score} of {result.total} right.{result.earned ? ` You earned ${result.earned} points.` : ''}</p>
      {exam.group === 'international' ? <p className="mt-1 text-ink-600">This is a practice result, not an official or predicted score.</p> : null}

      {exam.slug === 'level-test' ? (
        <div className="mt-6 rounded-2xl bg-brand-50 p-6">
          <p className="text-xl font-semibold">{level ? `Start at level ${level}` : 'You did well at every level'}</p>
          <p className="mt-1 text-ink-700">{level ? 'If the first lesson feels too easy or too hard, move one level up or down.' : 'Try the exam practice, or use the B2 lessons to fill any gaps.'}</p>
          <ButtonLink to={level ? `/learn#${level}` : '/exams#international'} className="mt-4">{level ? `See ${level} lessons` : 'See exams'}</ButtonLink>
        </div>
      ) : null}
      {scored.length > 1 ? (
        <dl className="mt-7 max-w-xl space-y-3">
          {scored.map((section) => (
            <div key={section.title}>
              <div className="flex justify-between"><dt className="font-medium text-ink-800">{section.title}</dt><dd className="text-ink-700 tabular-nums">{section.score} of {section.total}</dd></div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ink-200"><div className="h-full rounded-full bg-brand-600" style={{ width: `${(section.score / section.total) * 100}%` }} /></div>
            </div>
          ))}
        </dl>
      ) : null}

      {status === 'anonymous' ? <p className="mt-6 text-ink-700">This result is not saved. <Link to="/register" className="font-medium text-brand-700 underline underline-offset-4">Create a free account</Link> to follow your results over time.</p> : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button size="lg" onClick={onAgain}>Take it again</Button>
        <ButtonLink to="/request-tutor?subject=Exam%20Preparation" variant="outline">Get help from a tutor</ButtonLink>
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Check your answers</h2>
        {wrong > 0 && wrong < result.total ? <Button variant="outline" size="sm" onClick={() => setOnlyWrong(!onlyWrong)}>{onlyWrong ? `Show all ${result.total}` : `Show only the ${wrong} to improve`}</Button> : null}
      </div>
      {wrong === 0 ? <p className="mt-2 text-ink-700">Everything is right.</p> : null}
      {result.sections.map((section) => section.parts.map((part, partIndex) => {
        const shown = part.questions.filter((question) => !isScored(question) || !onlyWrong || wrong === 0 || !question.correct)
        if (!shown.length) return null
        return (
          <section key={`${section.title}-${partIndex}`} className="mt-8 border-t border-ink-200 pt-6">
            {partIndex === 0 || part.title ? <h3 className="text-lg font-semibold">{[partIndex === 0 || !part.title ? section.title : '', part.title].filter(Boolean).join(': ')}</h3> : null}
            {part.passage || part.audio ? (
              <details className="mt-3 rounded-xl bg-ink-50 p-4">
                <summary className="cursor-pointer font-medium text-brand-800">{part.audio ? 'Read what was said' : 'Read the text again'}</summary>
                <div className="mt-3 space-y-2 whitespace-pre-line text-ink-800">{part.passage?.text ?? part.audio?.map(([, text], index) => <p key={index}>{text}</p>)}</div>
              </details>
            ) : null}
            <div className="mt-5 space-y-9">
              {shown.map((question) => isScored(question) ? (
                <div key={question.id}>
                  <QuestionInput question={question} value={question.given ?? ''} onChange={() => undefined} marked />
                  <Verdict question={question} correct={Boolean(question.correct)} />
                  {!question.given ? <p className="mt-2 text-sm text-ink-600">You did not answer this one.</p> : null}
                </div>
              ) : question.type === 'write' ? (
                <div key={question.id}>
                  <p className="font-medium text-ink-900">{question.q}</p>
                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <div className="rounded-xl border border-ink-200 p-5"><h4 className="font-semibold">Yours</h4><p className="mt-2 whitespace-pre-line text-ink-800">{answers[question.id]?.trim() || 'You did not write anything.'}</p></div>
                    <div className="rounded-xl bg-brand-50 p-5"><h4 className="font-semibold">A strong answer</h4><p className="mt-2 whitespace-pre-line text-ink-800">{question.model}</p></div>
                  </div>
                  <p className="mt-4 font-medium">Check yours:</p>
                  <ul className="mt-1 list-disc pl-5 text-ink-700">{question.tips?.map((tip) => <li key={tip}>{tip}</li>)}</ul>
                </div>
              ) : null)}
            </div>
          </section>
        )
      }))}
    </div>
  )
}

function Intro({ exam, saved, onStart, onResume }: { exam: ExamInfo; saved: boolean; onStart: () => void; onResume: () => void }) {
  return (
    <div>
      <nav aria-label="Breadcrumb" className="text-sm"><Link to={`/exams#${exam.group}`} className="font-medium text-brand-700 underline underline-offset-4">All exams</Link></nav>
      <h1 className="mt-3 text-3xl font-bold tracking-[-0.02em] sm:text-4xl">{exam.group.startsWith('grade-') ? `Grade ${exam.group.slice(6)} ` : ''}{exam.title}</h1>
      <p className="mt-2 text-lg text-ink-700">{exam.summary}</p>
      <dl className="mt-6 divide-y divide-ink-200 rounded-2xl border border-ink-200">
        {exam.sections.map((section) => <div key={section.title} className="flex justify-between gap-4 px-5 py-3.5"><dt className="font-medium text-ink-900">{section.title}</dt><dd className="whitespace-nowrap text-ink-700">{section.minutes} minutes</dd></div>)}
        <div className="flex justify-between gap-4 px-5 py-3.5 font-semibold text-ink-900"><dt>{contents(exam)}</dt><dd className="whitespace-nowrap">{exam.minutes} minutes</dd></div>
      </dl>
      <div className="mt-6 space-y-2 text-ink-700">
        {exam.real ? <p><strong className="text-ink-900">The real exam.</strong> {exam.real}</p> : null}
        <p><strong className="text-ink-900">This practice.</strong> {exam.ours}</p>
        <p>The clock starts when you do. If you close the page, your answers are kept on this device but the time keeps running.</p>
      </div>
      <div className="mt-7 flex flex-wrap gap-3">
        {saved ? <Button size="lg" onClick={onResume}>Continue your exam</Button> : null}
        <Button size="lg" variant={saved ? 'outline' : 'primary'} onClick={onStart}>{saved ? 'Start a new one' : 'Start'}</Button>
      </div>
      {exam.mark ? <p className="mt-10 text-sm text-ink-500">{exam.mark} Tedor Tutors is independent, and its owner has not reviewed or approved this material.</p> : null}
    </div>
  )
}

function Exam({ info }: { info: ExamInfo }) {
  const key = `exam:${info.slug}`
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [saved, setSaved] = useState(() => readLocal<Attempt>(key))
  const [exam, setExam] = useState<ExamPaper | null>(null)
  const [result, setResult] = useState<ExamResult | null>(null)
  const [finished, setFinished] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  async function begin(from: Attempt | null) {
    setBusy(true)
    setProblem('')
    try {
      const seed = from?.seed ?? newSeed()
      const paper = await getJson<ExamPaper>(`/api/learning/exams/${info.slug}?seed=${seed}`)
      const started = from ?? { seed, section: 0, startedAt: Date.now(), endsAt: Date.now() + (paper.paper[0]?.minutes ?? 1) * 60_000, answers: {}, flags: [] }
      setExam(paper)
      setResult(null)
      setFinished(false)
      change(started)
      window.scrollTo?.(0, 0)
    } catch (error) {
      setProblem(describeError(error))
    }
    setBusy(false)
  }
  const change = useCallback((next: Attempt) => {
    setAttempt(next)
    writeLocal(key, next)
  }, [key])

  const finish = useCallback(async (done: Attempt) => {
    setAttempt(done)
    setFinished(true)
    setProblem('')
    try {
      // Essays stay on this device. Only answers that can be marked are sent.
      const scored = new Set(exam?.paper.flatMap((section) => section.parts.flatMap((part) => part.questions)).filter(isScored).map((question) => question.id))
      const answers = Object.fromEntries(Object.entries(done.answers).filter(([id]) => scored.has(id)).map(([id, value]) => [id, value.slice(0, 400)]))
      const marked = await postJson<ExamResult>(`/api/learning/exams/${info.slug}/attempts`, { seed: done.seed, seconds: Math.min(86_400, Math.round((Date.now() - done.startedAt) / 1000)), answers })
      writeLocal(key, null)
      setSaved(null)
      setResult(marked)
      refreshProgress()
      window.scrollTo?.(0, 0)
    } catch (error) {
      setProblem(describeError(error))
    }
  }, [exam, info.slug, key])

  // During an exam the page holds the exam and nothing else, so the clock is always in view.
  if (exam && attempt && !finished) {
    return (
      <main id="main-content" className="min-h-screen bg-white pb-12">
        <Container className="max-w-5xl">
          <div className="flex items-center justify-between gap-4 pt-4 text-sm">
            <h1 className="text-base font-semibold text-ink-700">{info.title}</h1>
            <Link to="/exams" className="font-medium text-brand-700 underline underline-offset-4">Leave, keep my answers</Link>
          </div>
          <Runner exam={exam} attempt={attempt} onChange={change} onFinish={(done) => void finish(done)} />
        </Container>
      </main>
    )
  }
  return <PageShell><Container className="max-w-5xl">{outside()}</Container></PageShell>

  function outside() {
    if (result && attempt) return <Results exam={info} result={result} answers={attempt.answers} onAgain={() => void begin(null)} />
    if (attempt) {
      return problem
        ? <Alert tone="error"><p>Your answers are safe on this device, but they could not be marked. {problem}</p><Button className="mt-3" size="sm" variant="outline" onClick={() => void finish(attempt)}>Try again</Button></Alert>
        : <p role="status" className="py-16 text-center text-lg text-ink-700">Marking your answers…</p>
    }
    return (
      <>
        <Intro exam={info} saved={Boolean(saved)} onStart={() => void begin(null)} onResume={() => void begin(saved)} />
        {busy ? <p role="status" className="mt-4 text-ink-600">Preparing your paper…</p> : null}
        {problem ? <Alert tone="error" className="mt-4">{problem}</Alert> : null}
      </>
    )
  }
}

export function ExamPage() {
  const { slug = '' } = useParams()
  const { data, loading, error, reload } = useCatalog()
  const info = data?.exams.find((exam) => exam.slug === slug)
  if (info) return <Exam key={info.slug} info={info} />
  return (
    <PageShell>
      <Container className="max-w-5xl">
        <LoadState loading={loading} error={error} onRetry={reload} empty={data && <EmptyState title="We can’t find that exam" action={<ButtonLink to="/exams">All exams</ButtonLink>} />}>
          {null}
        </LoadState>
      </Container>
    </PageShell>
  )
}
