import { useState } from 'react'

import { Button } from '@/components/ui'

import { isCorrect } from './answers'
import { QuestionInput, Verdict } from './QuestionInput'
import type { Question } from './types'

export interface PracticeResult { score: number; missed: string[]; known: string[] }

/**
 * Questions one at a time, marked at once. A missed question comes back at the
 * end until it is right, but only the first try counts towards the score.
 */
export function Practice({ questions, onFinish }: { questions: Question[]; onFinish: (result: PracticeResult) => void }) {
  const [queue, setQueue] = useState(questions)
  const [value, setValue] = useState('')
  const [marked, setMarked] = useState<boolean | null>(null)
  const [missed, setMissed] = useState<string[]>([])
  const [run, setRun] = useState(0)
  const question = queue[0]
  if (!question) return null

  const done = questions.length - new Set(queue.map((item) => item.id)).size

  function check() {
    if (!question || !value.trim() || marked !== null) return
    const right = isCorrect(question, value)
    setMarked(right)
    setRun(right ? run + 1 : 0)
    if (!right && !missed.includes(question.id)) setMissed([...missed, question.id])
  }
  function next() {
    if (!question) return
    const rest = queue.slice(1)
    const after = marked ? rest : [...rest, question]
    setQueue(after)
    setValue('')
    setMarked(null)
    if (after.length === 0) {
      const known = questions.map((item) => item.id).filter((id) => !missed.includes(id))
      onFinish({ score: Math.round((known.length / questions.length) * 100), missed, known })
    }
  }

  return (
    <div>
      <div className="flex items-center gap-4">
        <div role="progressbar" aria-label="Questions finished" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={done} className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink-200">
          <div className="h-full rounded-full bg-emerald-600 transition-[width] duration-300" style={{ width: `${(done / questions.length) * 100}%` }} />
        </div>
        <span className="text-sm font-medium text-ink-600 tabular-nums">{done}/{questions.length}</span>
      </div>
      <p className="mt-2 min-h-6 text-sm font-semibold text-accent-800">{run >= 3 ? `${run} right in a row` : ''}</p>

      <div key={`${question.id}-${queue.length}-${missed.length}`} className="mt-2">
        <QuestionInput question={question} value={value} onChange={setValue} marked={marked !== null} onSubmit={marked === null ? check : next} />
      </div>
      {marked !== null ? <Verdict question={question} correct={marked} /> : null}
      <div className="mt-6">
        {marked === null ? (
          <Button size="lg" onClick={check} disabled={!value.trim()}>Check</Button>
        ) : (
          <Button size="lg" onClick={next} autoFocus>{queue.length === 1 && marked ? 'Finish' : 'Continue'}</Button>
        )}
      </div>
    </div>
  )
}
