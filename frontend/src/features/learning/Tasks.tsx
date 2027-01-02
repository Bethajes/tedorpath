import { useEffect, useRef, useState } from 'react'

import { Button, Textarea } from '@/components/ui'
import { cn } from '@/lib/cn'

import { clock } from './clock'
import type { Question } from './types'

const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0)

function Tips({ tips }: { tips?: string[] }) {
  if (!tips?.length) return null
  return (
    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-600">
      {tips.map((tip) => <li key={tip}>{tip}</li>)}
    </ul>
  )
}

export function WritingTask({ question, value, onChange }: { question: Question; value: string; onChange: (value: string) => void }) {
  const words = countWords(value)
  const goal = typeof question.words === 'number' ? question.words : 0
  return (
    <div>
      <p id={`q-${question.id}`} className="text-lg leading-relaxed font-medium text-ink-900">{question.q}</p>
      <Tips tips={question.tips} />
      <Textarea aria-labelledby={`q-${question.id}`} className="mt-4" rows={goal > 120 ? 14 : 8} value={value} maxLength={8000} onChange={(event) => onChange(event.target.value)} />
      <p className="mt-2 text-sm text-ink-600">
        {words} {words === 1 ? 'word' : 'words'}
        {goal ? ` of at least ${goal}` : ''}
        {question.minutes ? ` · about ${question.minutes} minutes` : ''}
      </p>
    </div>
  )
}

const canRecord = () => typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)

/** Records the learner's voice. It stays in this browser tab and is never uploaded. */
export function SpeakingTask({ question }: { question: Question }) {
  const limit = question.seconds ?? 60
  const [phase, setPhase] = useState<'ready' | 'prepare' | 'record' | 'done'>('ready')
  const [left, setLeft] = useState(0)
  const [audio, setAudio] = useState<string | null>(null)
  const [problem, setProblem] = useState('')
  const recorder = useRef<MediaRecorder | null>(null)
  const live = useRef(true)

  const release = () => recorder.current?.stream.getTracks().forEach((track) => track.stop())
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
      release()
    }
  }, [])
  useEffect(() => () => {
    if (audio) URL.revokeObjectURL(audio)
  }, [audio])

  async function record() {
    setProblem('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!live.current) return stream.getTracks().forEach((track) => track.stop())
      const next = new MediaRecorder(stream)
      const chunks: Blob[] = []
      next.ondataavailable = (event) => chunks.push(event.data)
      next.onstop = () => {
        release()
        if (live.current) setAudio(URL.createObjectURL(new Blob(chunks, { type: next.mimeType })))
      }
      recorder.current = next
      next.start()
      setLeft(limit)
      setPhase('record')
    } catch {
      setProblem('We could not use the microphone. Allow it in your browser, or practise aloud without recording.')
      setPhase('ready')
    }
  }
  function finish() {
    if (recorder.current?.state === 'recording') recorder.current.stop()
    setPhase('done')
  }

  useEffect(() => {
    if (phase !== 'prepare' && phase !== 'record') return
    const timer = setInterval(() => setLeft((seconds) => seconds - 1), 1000)
    return () => clearInterval(timer)
  }, [phase])
  useEffect(() => {
    if (left > 0) return
    if (phase === 'prepare') void record()
    if (phase === 'record') finish()
    // oxlint-disable-next-line react/exhaustive-deps
  }, [left, phase])

  return (
    <div>
      <p className="text-lg leading-relaxed font-medium text-ink-900">{question.q}</p>
      <Tips tips={question.tips} />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {canRecord() && (phase === 'ready' || phase === 'done') ? (
          <Button
            onClick={() => {
              setAudio(null)
              if (question.prep) {
                setLeft(question.prep)
                setPhase('prepare')
              } else void record()
            }}
          >
            {phase === 'done' ? 'Record again' : question.prep ? `Prepare for ${question.prep} seconds, then record` : 'Start recording'}
          </Button>
        ) : null}
        {phase === 'prepare' ? <Button onClick={() => void record()}>Start now</Button> : null}
        {phase === 'record' ? <Button variant="accent" onClick={finish}>Stop</Button> : null}
        {phase === 'prepare' || phase === 'record' ? (
          <p role="timer" className={cn('font-semibold tabular-nums', phase === 'record' ? 'text-red-700' : 'text-ink-700')}>
            {phase === 'record' ? 'Recording' : 'Get ready'} {clock(left)}
          </p>
        ) : null}
      </div>
      {!canRecord() ? <p className="mt-3 text-sm text-ink-600">This browser cannot record. Speak aloud for {limit} seconds, or open the page in Chrome or Safari.</p> : null}
      {problem ? <p role="alert" className="mt-3 text-sm text-red-700">{problem}</p> : null}
      {audio ? <audio controls src={audio} className="mt-4 w-full max-w-md" aria-label="Your recording" /> : null}
      <p className="mt-3 text-sm text-ink-500">Your voice stays on your device. Nothing is uploaded.</p>
    </div>
  )
}
