import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { ButtonLink, EmptyState, LoadState } from '@/components/common'
import { Container, PageShell } from '@/components/layout/PageShell'
import { Alert, Button } from '@/components/ui'
import { getJson } from '@/lib/api'
import { cn } from '@/lib/cn'
import { describeError } from '@/lib/errors'
import { useAsyncData } from '@/lib/useAsyncData'

import { BreakReminder } from './BreakReminder'
import { readLocal, writeLocal } from './local'
import { Practice, type PracticeResult } from './Practice'
import { saveLesson, useProgress } from './progress'
import { canSpeak, say } from './speech'
import { SpeakingTask, WritingTask } from './Tasks'
import type { Lesson, Word } from './types'

const STEPS = ['Learn', 'Watch', 'Words', 'Practise', 'Speak and write'] as const

/** Loads YouTube only when asked, which saves data and keeps the page private until then. */
function Video({ video }: { video: Lesson['video'] }) {
  const [open, setOpen] = useState(false)
  return (
    <figure>
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-ink-950">
        {open ? (
          <iframe className="absolute inset-0 size-full" src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`} title={video.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="group absolute inset-0 size-full" aria-label={`Play video: ${video.title}`}>
            <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" loading="lazy" className="size-full object-cover opacity-80 transition-opacity group-hover:opacity-100" />
            <span className="absolute inset-0 m-auto grid size-18 place-items-center rounded-full bg-accent-500 text-ink-950">
              <svg viewBox="0 0 20 20" className="ml-1 size-8" fill="currentColor" aria-hidden="true"><path d="M5 3.5v13l11-6.5z" /></svg>
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-3 text-ink-700">
        {video.title}, by {video.channel}.{' '}
        <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer" className="font-medium text-brand-700 underline underline-offset-4">Watch on YouTube</a>.
      </figcaption>
    </figure>
  )
}

function WordCard({ word }: { word: Word }) {
  const [open, setOpen] = useState(false)
  return (
    <li className="flex flex-col rounded-xl border border-ink-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xl font-semibold text-ink-900">{word.word}</p>
        {canSpeak() ? (
          <button type="button" onClick={() => void say(`${word.word}. ${word.example}`)} className="grid size-11 place-items-center rounded-full text-brand-700 hover:bg-brand-50" aria-label={`Hear ${word.word}`}>
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8v4h3l4 3.5v-11L6 8zM13 7.5a3.5 3.5 0 0 1 0 5M15.2 5a7 7 0 0 1 0 10" /></svg>
          </button>
        ) : null}
      </div>
      <p className="mt-1 text-ink-700">{word.example}</p>
      {open ? <p className="mt-3 border-t border-ink-200 pt-3 font-medium text-ink-900">{word.meaning}</p> : (
        <button type="button" onClick={() => setOpen(true)} className="mt-3 self-start border-t border-transparent pt-3 font-medium text-brand-700 underline underline-offset-4">Show meaning</button>
      )}
    </li>
  )
}

function Finished({ lesson, result, earned, signedIn, onMore }: { lesson: Lesson; result: PracticeResult; earned: number | null; signedIn: boolean; onMore: () => void }) {
  return (
    <div>
      <p className="text-6xl font-bold text-ink-900 tabular-nums">{result.score}%</p>
      <p className="mt-2 text-lg text-ink-700">
        {result.score === 100 ? 'Every answer right the first time.' : result.score >= 70 ? 'Good work. You know this topic.' : 'You finished it. Try this lesson again tomorrow and compare.'}
        {earned ? ` You earned ${earned} points.` : ''}
      </p>
      {result.missed.length && signedIn ? <p className="mt-1 text-ink-700">The {result.missed.length === 1 ? 'question' : `${result.missed.length} questions`} you missed will come back in your review.</p> : null}
      {!signedIn ? <p className="mt-3 text-ink-700">This result is saved on this device. <Link to="/register" className="font-medium text-brand-700 underline underline-offset-4">Create a free account</Link> to keep it.</p> : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button size="lg" onClick={onMore}>Speak and write</Button>
        {lesson.next ? <ButtonLink to={`/learn/${lesson.next}`} variant="outline">Next lesson</ButtonLink> : <ButtonLink to="/exams" variant="outline">Try an exam</ButtonLink>}
      </div>
    </div>
  )
}

function LessonView({ lesson }: { lesson: Lesson }) {
  const [step, setStep] = useState(0)
  const [round, setRound] = useState(0)
  const [result, setResult] = useState<PracticeResult | null>(null)
  const [earned, setEarned] = useState<number | null>(null)
  const [problem, setProblem] = useState('')
  const [text, setText] = useState(() => readLocal<string>(`write:${lesson.slug}`) ?? '')
  const [showModel, setShowModel] = useState(false)
  const { signedIn, progress } = useProgress()
  const panel = useRef<HTMLDivElement>(null)
  const tabs = useRef<HTMLElement>(null)
  const moved = useRef(false)

  // A new step starts at its beginning, for eyes and for screen readers.
  useEffect(() => {
    if (!moved.current) return
    panel.current?.focus({ preventScroll: true })
    tabs.current?.scrollIntoView?.({ block: 'start' })
  }, [step])
  const go = (index: number) => {
    moved.current = true
    setStep(index)
  }

  async function save(body: PracticeResult) {
    setProblem('')
    try {
      setEarned(await saveLesson(signedIn, lesson.slug, body))
    } catch (error) {
      setProblem(describeError(error))
    }
  }

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm"><Link to={`/learn#${lesson.level}`} className="font-medium text-brand-700 underline underline-offset-4">All {lesson.level} lessons</Link></nav>
      <h1 className="mt-3 text-3xl font-bold tracking-[-0.02em] sm:text-4xl">{lesson.title}</h1>
      <p className="mt-2 text-lg text-ink-700">{lesson.goal} <span className="text-ink-500">({lesson.grammar})</span></p>
      {progress?.lessons[lesson.slug] !== undefined && !result ? <p className="mt-2 font-medium text-emerald-800">Your best score is {progress.lessons[lesson.slug]}%.</p> : null}

      <nav ref={tabs} aria-label="Lesson steps" className="-mx-5 scroll-mt-10 mt-6 overflow-x-auto border-b border-ink-200 bg-white px-5 sm:mx-0 sm:px-0">
        <ol className="flex">
          {STEPS.map((name, index) => (
            <li key={name}>
              <button type="button" aria-current={step === index ? 'step' : undefined} onClick={() => go(index)} className={cn('border-b-3 px-4 py-3 font-medium whitespace-nowrap', step === index ? 'border-brand-600 text-brand-800' : 'border-transparent text-ink-600 hover:text-ink-900')}>
                {name}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div ref={panel} tabIndex={-1} className="pt-7 outline-none">
        {step === 0 ? (
          <div className="space-y-8">
            {lesson.explain.map((item) => (
              <section key={item.heading}>
                <h2 className="text-xl font-semibold">{item.heading}</h2>
                <p className="mt-1.5 text-ink-700">{item.text}</p>
                <ul className="mt-3 space-y-1.5 border-l-4 border-brand-200 pl-4 text-ink-900">{item.examples.map((example) => <li key={example}>{example}</li>)}</ul>
              </section>
            ))}
            <section className="rounded-xl bg-accent-50 p-5">
              <h2 className="text-lg font-semibold">Common mistake</h2>
              <p className="mt-2 text-ink-700"><span className="font-semibold text-red-800">Not:</span> <s>{lesson.mistake.wrong}</s></p>
              <p className="mt-1 text-ink-900"><span className="font-semibold text-emerald-800">Say:</span> {lesson.mistake.right}</p>
            </section>
          </div>
        ) : null}
        {step === 1 ? <Video video={lesson.video} /> : null}
        {step === 2 ? (
          <>
            <p className="text-ink-700">Read each example and guess the meaning before you look.</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">{lesson.words.map((word) => <WordCard key={word.word} word={word} />)}</ul>
          </>
        ) : null}
        {step === 3 ? (
          result ? (
            <>
              <Finished lesson={lesson} result={result} earned={earned} signedIn={signedIn} onMore={() => go(4)} />
              {problem ? <Alert tone="error" className="mt-5"><p>Your result was not saved. {problem}</p><Button variant="outline" size="sm" className="mt-3" onClick={() => void save(result)}>Save again</Button></Alert> : null}
              <button type="button" className="mt-5 font-medium text-brand-700 underline underline-offset-4" onClick={() => { setResult(null); setEarned(null); setRound(round + 1) }}>Practise again</button>
            </>
          ) : (
            <Practice key={round} questions={lesson.practise} onFinish={(body) => { setResult(body); void save(body) }} />
          )
        ) : null}
        {step === 4 ? (
          <div className="space-y-10">
            <section>
              <h2 className="mb-3 text-xl font-semibold">Speak</h2>
              <SpeakingTask question={{ id: 'speak', type: 'speak', q: lesson.speak, seconds: 60 }} />
            </section>
            <section>
              <h2 className="mb-3 text-xl font-semibold">Write</h2>
              <WritingTask question={{ id: 'write', type: 'write', q: lesson.write.prompt }} value={text} onChange={(next) => { setText(next); writeLocal(`write:${lesson.slug}`, next) }} />
              {showModel ? (
                <div className="mt-4 rounded-xl border-l-4 border-brand-300 bg-brand-50 p-5">
                  <h3 className="font-semibold">One possible answer</h3>
                  <p className="mt-2 whitespace-pre-line text-ink-800">{lesson.write.model}</p>
                </div>
              ) : <Button variant="outline" className="mt-4" onClick={() => setShowModel(true)}>Compare with a model answer</Button>}
            </section>
            <p className="text-ink-700">Want a person to listen or to correct your writing? <Link to="/request-tutor?subject=English" className="font-medium text-brand-700 underline underline-offset-4">Ask for an English tutor</Link>.</p>
            {lesson.next ? <ButtonLink to={`/learn/${lesson.next}`}>Next lesson</ButtonLink> : <ButtonLink to="/exams">Try an exam</ButtonLink>}
          </div>
        ) : null}
        {step < 3 ? <Button size="lg" className="mt-8" onClick={() => go(step + 1)}>Next: {STEPS[step + 1]?.toLowerCase()}</Button> : null}
      </div>
    </>
  )
}

export function LessonPage() {
  const { slug = '' } = useParams()
  const { data, loading, error, reload } = useAsyncData(() => getJson<Lesson>(`/api/learning/lessons/${encodeURIComponent(slug)}`), [slug], describeError)
  return (
    <PageShell>
      <Container className="max-w-3xl">
        <BreakReminder />
        <LoadState loading={loading} error={error && error !== 'Lesson not found.' ? error : null} onRetry={reload} empty={!data && !loading && <><h1 className="sr-only">Lesson not found</h1><EmptyState title="We can’t find that lesson" action={<ButtonLink to="/learn">All lessons</ButtonLink>} /></>}>
          {data ? <LessonView key={data.slug} lesson={data} /> : null}
        </LoadState>
      </Container>
    </PageShell>
  )
}
