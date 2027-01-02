import { useEffect, useState } from 'react'

import { Button, Input } from '@/components/ui'
import { cn } from '@/lib/cn'

import { canSpeak, play, stopSpeaking } from './speech'
import type { Line, Question } from './types'

/** Plays speech, a limited number of times if asked. Shows the text where the device has no voice. */
export function Listen({ lines, limit, label = 'Play', slow = false }: { lines: Line[]; limit?: number; label?: string; slow?: boolean }) {
  const [playing, setPlaying] = useState(false)
  const [used, setUsed] = useState(0)
  useEffect(() => stopSpeaking, [])

  if (!canSpeak()) {
    return (
      <div className="rounded-xl border border-ink-200 bg-ink-50 p-4">
        <p className="text-sm text-ink-600">This browser cannot read aloud, so here is the text instead. Try Chrome or Safari to practise listening.</p>
        <div className="mt-2 space-y-1.5 text-ink-900">{lines.map(([, text], index) => <p key={index}>{text}</p>)}</div>
      </div>
    )
  }

  const left = limit === undefined ? null : limit - used
  const start = async (rate?: number) => {
    setUsed((count) => count + 1)
    setPlaying(true)
    await play(lines, rate)
    setPlaying(false)
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={() => void start()} disabled={playing || left === 0} aria-label={playing ? 'Playing' : label}>
        <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true" fill="currentColor"><path d="M5 3.5v13l11-6.5z" /></svg>
        {playing ? 'Playing…' : label}
      </Button>
      {slow ? (
        <Button variant="outline" onClick={() => void start(0.65)} disabled={playing || left === 0}>
          Slowly
        </Button>
      ) : null}
      {left !== null ? <span className="text-sm text-ink-600">{left === 0 ? 'No plays left' : `${left} ${left === 1 ? 'play' : 'plays'} left`}</span> : null}
    </div>
  )
}

interface Props {
  question: Question
  value: string
  onChange: (value: string) => void
  /** Shows which answer was right and stops changes. */
  marked?: boolean
  onSubmit?: () => void
  playLimit?: number
}

export function QuestionInput({ question, value, onChange, marked = false, onSubmit, playLimit }: Props) {
  return (
    <div>
      <p id={`q-${question.id}`} className="text-lg leading-relaxed font-medium whitespace-pre-line text-ink-900">{question.q}</p>
      {question.say ? <div className="mt-4"><Listen lines={[['A', question.say]]} limit={playLimit} slow={playLimit === undefined} /></div> : null}
      <div className="mt-4">
        {question.type === 'choice' ? <Choices question={question} value={value} onChange={onChange} marked={marked} /> : null}
        {question.type === 'text' || question.type === 'dictation' ? (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              onSubmit?.()
            }}
          >
            <Input
              aria-labelledby={`q-${question.id}`}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              readOnly={marked}
              maxLength={300}
              placeholder={question.type === 'text' ? 'Your answer' : 'Type the whole sentence'}
              // The keyboard must not do the exercise for the learner.
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </form>
        ) : null}
        {question.type === 'build' ? <Builder question={question} value={value} onChange={onChange} marked={marked} /> : null}
      </div>
    </div>
  )
}

function Choices({ question, value, onChange, marked }: Omit<Props, 'onSubmit'>) {
  return (
    <div role="radiogroup" aria-labelledby={`q-${question.id}`} className="grid gap-2.5">
      {question.options?.map((option) => {
        const chosen = value === option
        const right = marked && question.answers?.includes(option)
        const wrong = marked && chosen && !right
        return (
          <label
            key={option}
            className={cn(
              'flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-2.5 text-ink-900 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600',
              marked && 'cursor-default',
              right ? 'border-emerald-600 bg-emerald-50' : wrong ? 'border-red-500 bg-red-50' : chosen ? 'border-brand-600 bg-brand-50' : 'border-ink-200 bg-white',
              !marked && !chosen && 'hover:border-brand-300',
            )}
          >
            <input type="radio" className="size-4 shrink-0 accent-brand-600" name={`q-${question.id}`} checked={chosen} disabled={marked} onChange={() => onChange(option)} />
            <span className="min-w-0 flex-1 wrap-anywhere">{option}</span>
            {right ? <span className="text-sm font-semibold text-emerald-800">Right answer</span> : null}
            {wrong ? <span className="text-sm font-semibold text-red-800">Your answer</span> : null}
          </label>
        )
      })}
    </div>
  )
}

/** Tap the words into order. The value is the sentence so far. */
function Builder({ question, value, onChange, marked }: Omit<Props, 'onSubmit'>) {
  const tiles = Array.isArray(question.words) ? question.words : []
  const used = value ? value.split(' ') : []
  // The same word can be there twice, so count copies instead of names.
  const spare = [...used]
  const free = tiles.map((word) => {
    const at = spare.indexOf(word)
    if (at === -1) return true
    spare.splice(at, 1)
    return false
  })
  const tile = 'min-h-11 rounded-lg border-2 px-3.5 py-1.5 text-ink-900 transition-colors'
  return (
    <div>
      <div aria-label="Your sentence" role="group" className="flex min-h-16 flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-ink-300 bg-ink-50 p-3">
        {used.length === 0 ? <span className="px-1 text-ink-500">Tap the words below</span> : null}
        {used.map((word, index) => (
          <button key={index} type="button" disabled={marked} aria-label={`Remove ${word}`} className={cn(tile, 'border-brand-300 bg-white hover:border-red-400')} onClick={() => onChange(used.filter((_, at) => at !== index).join(' '))}>
            {word}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {tiles.map((word, index) => (
          <button key={index} type="button" disabled={marked || !free[index]} className={cn(tile, 'border-ink-200 bg-white hover:border-brand-400 disabled:opacity-30')} onClick={() => onChange([...used, word].join(' '))}>
            {word}
          </button>
        ))}
      </div>
    </div>
  )
}

/** The verdict under a marked question. */
export function Verdict({ question, correct }: { question: Question; correct: boolean }) {
  return (
    <div role="status" className={cn('mt-4 rounded-xl border-l-4 p-4', correct ? 'border-emerald-600 bg-emerald-50' : 'border-red-500 bg-red-50')}>
      <p className={cn('font-semibold', correct ? 'text-emerald-900' : 'text-red-900')}>{correct ? 'Correct' : 'Not quite'}</p>
      {!correct && question.type !== 'choice' ? <p className="mt-1 text-ink-900">Answer: <strong>{question.answers?.[0]}</strong></p> : null}
      {question.why ? <p className="mt-1 text-ink-800">{question.why}</p> : null}
    </div>
  )
}
