import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { ButtonLink, EmptyState, LoadState } from '@/components/common'
import { Container, PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { getJson } from '@/lib/api'
import { cn } from '@/lib/cn'
import { describeError } from '@/lib/errors'
import { useAsyncData } from '@/lib/useAsyncData'

import { isCorrect, shuffled } from './answers'
import { BreakReminder } from './BreakReminder'
import { readLocal, writeLocal } from './local'
import { Practice } from './Practice'
import { saveGame, saveReview, useProgress } from './progress'
import { QuestionInput, Verdict } from './QuestionInput'
import type { GamePool, Question, Word } from './types'

const GAMES = [
  { id: 'sprint', title: 'Word sprint', text: 'Match words with their meanings. You have 60 seconds.' },
  { id: 'builder', title: 'Sentence builder', text: 'Put the words in order. Eight sentences.' },
  { id: 'listen', title: 'Listen and type', text: 'Hear a sentence and write it. Eight sentences.' },
] as const
type GameId = (typeof GAMES)[number]['id']

const SPRINT_SECONDS = 60

function wordQuestion(words: Word[], avoid?: string): Question {
  const [right, ...rest] = shuffled(words.filter((word) => word.word !== avoid))
  const meanings = [right, ...rest.filter((word) => word.meaning !== right?.meaning).slice(0, 3)].map((word) => word?.meaning ?? '')
  return { id: right?.word ?? '', type: 'choice', q: right?.word ?? '', options: shuffled(meanings), answers: [meanings[0] ?? ''] }
}

function Sprint({ words, onEnd }: { words: Word[]; onEnd: (score: number) => void }) {
  const [left, setLeft] = useState(SPRINT_SECONDS)
  const [score, setScore] = useState(0)
  const [question, setQuestion] = useState(() => wordQuestion(words))
  const [wrong, setWrong] = useState<string | null>(null)

  useEffect(() => {
    const timer = setInterval(() => setLeft((seconds) => seconds - 1), 1000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (left <= 0) onEnd(score)
    // oxlint-disable-next-line react/exhaustive-deps
  }, [left])

  function answer(option: string) {
    if (!isCorrect(question, option)) return setWrong(option)
    setWrong(null)
    setScore(score + 1)
    setQuestion(wordQuestion(words, question.q))
  }
  return (
    <div>
      <div className="flex justify-between font-semibold tabular-nums"><span role="timer">{left} seconds</span><span aria-live="polite">{score} right</span></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-200"><div className="h-full bg-accent-500 transition-[width] duration-1000 ease-linear" style={{ width: `${(left / SPRINT_SECONDS) * 100}%` }} /></div>
      <p className="mt-8 text-center text-4xl font-bold text-ink-900">{question.q}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {question.options?.map((option) => (
          <button key={option} type="button" onClick={() => answer(option)} className={cn('min-h-14 rounded-xl border-2 px-4 py-3 text-left text-ink-900', option === wrong ? 'border-red-500 bg-red-50' : 'border-ink-200 bg-white hover:border-brand-400')}>
            {option}
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-6 text-center text-red-800" aria-live="polite">{wrong ? 'Not that one. Try again.' : ''}</p>
    </div>
  )
}

function Sentences({ kind, sentences, onEnd }: { kind: 'build' | 'dictation'; sentences: string[]; onEnd: (score: number) => void }) {
  const rounds = useMemo<Question[]>(
    () => shuffled(sentences).slice(0, 8).map((sentence) => ({
      id: sentence, type: kind, answers: [sentence],
      ...(kind === 'build' ? { q: 'Put the words in order.', words: shuffled(sentence.split(' ')) } : { q: 'Listen and type what you hear.', say: sentence }),
    })),
    [kind, sentences],
  )
  const [at, setAt] = useState(0)
  const [value, setValue] = useState('')
  const [marked, setMarked] = useState<boolean | null>(null)
  const [score, setScore] = useState(0)
  const question = rounds[at]
  if (!question) return null

  function check() {
    if (!question || !value.trim() || marked !== null) return
    const right = isCorrect(question, value)
    setMarked(right)
    if (right) setScore(score + 1)
  }
  function next() {
    if (at + 1 === rounds.length) return onEnd(score)
    setAt(at + 1)
    setValue('')
    setMarked(null)
  }
  return (
    <div>
      <p className="mb-4 font-semibold text-ink-700 tabular-nums">Sentence {at + 1} of {rounds.length} · {score} right</p>
      <QuestionInput key={question.id} question={question} value={value} onChange={setValue} marked={marked !== null} onSubmit={marked === null ? check : next} />
      {marked !== null ? <Verdict question={question} correct={marked} /> : null}
      <Button size="lg" className="mt-6" onClick={marked === null ? check : next} disabled={!value.trim()}>{marked === null ? 'Check' : at + 1 === rounds.length ? 'Finish' : 'Next'}</Button>
    </div>
  )
}

export function PracticeGamesPage() {
  const { data, loading, error, reload } = useAsyncData(() => getJson<GamePool>('/api/learning/games'), [], describeError)
  const { signedIn } = useProgress()
  const [level, setLevel] = useState(() => readLocal<string>('game-level') ?? 'A1')
  const [game, setGame] = useState<GameId | null>(null)
  const [round, setRound] = useState(0)
  const [ended, setEnded] = useState<{ score: number; earned: number; best: number; record: boolean } | null>(null)
  const pool = data?.find((item) => item.level === level) ?? data?.[0]

  function start(id: GameId) {
    setEnded(null)
    setRound(round + 1)
    setGame(id)
  }
  async function end(score: number) {
    const key = `best:${game}:${level}`
    const before = readLocal<number>(key) ?? 0
    if (score > before) writeLocal(key, score)
    setEnded({ score, earned: 0, best: Math.max(before, score), record: score > before })
    if (signedIn && score > 0) {
      const earned = await saveGame(score).catch(() => 0)
      setEnded((current) => current && { ...current, earned })
    }
  }

  return (
    <PageShell>
      <Container className="max-w-3xl">
        <BreakReminder />
        <Link to="/learn" className="text-sm font-medium text-brand-700 underline underline-offset-4">Learn English</Link>
        <h1 className="mt-3 text-3xl font-bold tracking-[-0.02em] sm:text-4xl">Practice games</h1>
        <LoadState loading={loading} error={error} onRetry={reload}>
          {!game && pool ? (
            <>
              <fieldset className="mt-6">
                <legend className="font-medium text-ink-900">Your level</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {data?.map((item) => (
                    <button key={item.level} type="button" aria-pressed={item.level === pool.level} onClick={() => { setLevel(item.level); writeLocal('game-level', item.level) }} className={cn('min-h-11 min-w-14 rounded-lg border-2 px-4 font-semibold', item.level === pool.level ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-ink-200 text-ink-700 hover:border-brand-300')}>{item.level}</button>
                  ))}
                </div>
              </fieldset>
              <ul className="mt-6 divide-y divide-ink-200 rounded-2xl border border-ink-200">
                {GAMES.map((item) => {
                  const best = readLocal<number>(`best:${item.id}:${level}`)
                  return (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                      <div>
                        <h2 className="text-xl font-semibold">{item.title}</h2>
                        <p className="text-ink-600">{item.text}{best ? ` Your best at ${level}: ${best}.` : ''}</p>
                      </div>
                      <Button onClick={() => start(item.id)} aria-label={`Play ${item.title}`}>Play</Button>
                    </li>
                  )
                })}
              </ul>
            </>
          ) : null}
          {game && pool ? (
            <section className="mt-6 rounded-2xl border border-ink-200 bg-white p-5 sm:p-8" aria-label={GAMES.find((item) => item.id === game)?.title}>
              {ended ? (
                <div className="text-center">
                  <p className="text-6xl font-bold text-ink-900 tabular-nums">{ended.score}</p>
                  <p className="mt-2 text-lg text-ink-700">{ended.record ? 'A new personal best!' : `Your best is ${ended.best}.`}{ended.earned ? ` You earned ${ended.earned} points.` : ''}</p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Button size="lg" onClick={() => start(game)}>Play again</Button>
                    <Button size="lg" variant="outline" onClick={() => setGame(null)}>Choose another game</Button>
                  </div>
                </div>
              ) : game === 'sprint' ? <Sprint key={round} words={pool.words} onEnd={(score) => void end(score)} /> : (
                <Sentences key={round} kind={game === 'builder' ? 'build' : 'dictation'} sentences={pool.sentences} onEnd={(score) => void end(score)} />
              )}
            </section>
          ) : null}
        </LoadState>
      </Container>
    </PageShell>
  )
}

function Review() {
  const [round, setRound] = useState(0)
  const { data, loading, error, reload } = useAsyncData(() => getJson<Question[]>('/api/learning/review'), [round], describeError)
  const [earned, setEarned] = useState<number | null>(null)
  const { progress } = useProgress()
  return (
    <Container className="max-w-3xl">
      <Link to="/learn" className="text-sm font-medium text-brand-700 underline underline-offset-4">Learn English</Link>
      <h1 className="mt-3 text-3xl font-bold tracking-[-0.02em] sm:text-4xl">Review your mistakes</h1>
      <p className="mt-2 text-ink-700">Questions you missed come back after one day, then three, seven and twenty-one. That is how they stick.</p>
      <div className="mt-8">
        {earned !== null ? (
          <EmptyState title={`Review finished. You earned ${earned} points.`} action={progress?.reviewDue ? <Button onClick={() => { setEarned(null); setRound(round + 1) }}>Review {progress.reviewDue} more</Button> : <ButtonLink to="/learn">Back to the course</ButtonLink>} />
        ) : (
          <LoadState loading={loading} error={error} onRetry={reload} empty={data?.length === 0 && <EmptyState title="Nothing to review today" action={<ButtonLink to="/learn">Start a lesson</ButtonLink>}>When you miss a question in a lesson, it will appear here.</EmptyState>}>
            {data?.length ? <Practice key={round} questions={data} onFinish={({ missed, known }) => { setEarned(0); saveReview({ missed, known }).then(setEarned, () => setEarned(0)) }} /> : null}
          </LoadState>
        )}
      </div>
    </Container>
  )
}

export function ReviewPage() {
  return <RequireAuth><PageShell><Review /></PageShell></RequireAuth>
}
