import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AuthProvider } from '@/features/auth/AuthProvider'
import { resetAuthState } from '@/features/auth/authStore'

import { isCorrect } from './answers'
import { ExamPage } from './ExamPages'
import { LearnPage } from './LearnPage'
import { LessonPage } from './LessonPage'
import { PracticeGamesPage } from './PracticePages'
import { resetProgress } from './progress'

const lesson = {
  slug: 'one', level: 'A1', title: 'Lesson one', grammar: 'be', goal: 'Say hello.',
  video: { id: 'abcdefghijk', title: 'A video', channel: 'BBC' },
  explain: [{ heading: 'Use be', text: 'I am.', examples: ['I am Hana.'] }],
  mistake: { wrong: 'She nurse.', right: 'She is a nurse.' },
  words: [{ word: 'name', meaning: 'what people call you', example: 'My name is Dawit.' }],
  practise: [
    { id: 'q1', type: 'choice', q: 'They ___ here.', options: ['is', 'are'], answers: ['are'], why: 'Two people.' },
    { id: 'q2', type: 'build', q: 'Put the words in order.', words: ['ready.', 'are', 'We'], answers: ['We are ready.'] },
  ],
  speak: 'Say hello.', write: { prompt: 'Write hello.', model: 'Hello!' }, next: null,
}
const exam = {
  slug: 'mini', group: 'grade-6', stream: null, title: 'English', summary: 'Short.', real: null, ours: 'Practice.', mark: null, minutes: 2, questions: 2, tasks: 1,
  sections: [{ title: 'Reading', minutes: 1 }, { title: 'Writing', minutes: 1 }],
}
const paper = [
  { title: 'Reading', minutes: 1, parts: [{ title: null, passage: null, audio: null, questions: [{ id: 'a', type: 'choice', q: 'First?', options: ['x', 'y'] }, { id: 'b', type: 'text', q: 'Second ___' }] }] },
  { title: 'Writing', minutes: 1, parts: [{ title: null, passage: null, audio: null, questions: [{ id: 'w', type: 'write', q: 'Essay', words: 5, minutes: 1, tips: ['Check it.'] }] }] },
]
const catalog = {
  levels: [{ id: 'A1', name: 'Beginner', text: 'First words.' }], groups: [{ id: 'grade-6', title: 'Grade 6', text: '' }],
  lessons: [{ slug: 'one', level: 'A1', title: 'Lesson one', grammar: 'be', goal: 'Say hello.' }, { slug: 'two', level: 'A1', title: 'Lesson two', grammar: 'do', goal: 'Ask.' }],
  exams: [exam],
}
const progress = { xp: 120, todayXp: 30, goal: 50, streak: 3, week: [], lessons: { one: 80 }, attempts: [], reviewDue: 2 }
const marked = {
  score: 1, total: 2, percent: 50, earned: 0, saved: false,
  sections: [
    { ...paper[0], score: 1, total: 2, parts: [{ ...paper[0]?.parts[0], questions: [{ ...paper[0]?.parts[0]?.questions[0], answers: ['x'], why: 'Because x.', given: 'x', correct: true }, { ...paper[0]?.parts[0]?.questions[1], answers: ['two'], why: 'It is two.', given: 'tow', correct: false }] }] },
    { ...paper[1], score: 0, total: 0, parts: [{ ...paper[1]?.parts[0], questions: [{ ...paper[1]?.parts[0]?.questions[0], model: 'A model essay.', given: '' }] }] },
  ],
}

let calls: { method: string; path: string; body: Record<string, unknown> }[]
let signedIn: boolean

beforeEach(() => {
  calls = []
  signedIn = false
  window.localStorage.clear()
  resetAuthState()
  resetProgress()
  const routes: Record<string, () => unknown> = {
    'GET /api/auth/me': () => signedIn && { user: { id: 'u1', name: 'Sara', email: 's@example.com', role: 'CLIENT', image: null, createdAt: '2026-01-01T00:00:00Z', accountType: 'STUDENT' } },
    'GET /api/auth/providers': () => ({ providers: [] }),
    'GET /api/learning/catalog': () => catalog,
    'GET /api/learning/lessons/one': () => lesson,
    'GET /api/learning/me': () => progress,
    'POST /api/learning/lessons/one/complete': () => ({ earned: 30, progress }),
    'GET /api/learning/exams/mini': () => ({ ...exam, seed: 1, paper }),
    'POST /api/learning/exams/mini/attempts': () => marked,
    'GET /api/learning/games': () => [{ level: 'A1', words: ['a', 'b', 'c', 'd', 'e'].map((x) => ({ word: x, meaning: `means ${x}`, example: x })), sentences: ['We are here.'] }],
  }
  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const path = new URL(input, 'http://localhost').pathname
    const method = init.method ?? 'GET'
    calls.push({ method, path, body: init.body ? JSON.parse(String(init.body)) : {} })
    const data = routes[`${method} ${path}`]?.()
    return data
      ? new Response(JSON.stringify({ success: true, data }), { status: 200 })
      : new Response(JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'Sign in to continue.' } }), { status: 401 })
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const open = (path: string, route: string, element: ReactElement) =>
  render(<AuthProvider><MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={element} /></Routes></MemoryRouter></AuthProvider>)

describe('answers', () => {
  it('forgives capitals, punctuation and apostrophes, but not spelling', () => {
    const question = { id: '1', type: 'text' as const, q: '', answers: ['don’t live', '2,600'] }
    expect(isCorrect(question, " Don't live. ")).toBe(true)
    expect(isCorrect(question, '2,600')).toBe(true)
    expect(isCorrect(question, 'dont live')).toBe(false)
    expect(isCorrect(question, ' ')).toBe(false)
  })
})

describe('a lesson', () => {
  it('brings a missed question back, scores the first try, and keeps a guest’s result on the device', async () => {
    const user = userEvent.setup()
    open('/learn/one', '/learn/:slug', <LessonPage />)
    await user.click(await screen.findByRole('button', { name: 'Practise' }))

    await user.click(screen.getByRole('radio', { name: 'is' }))
    await user.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText('Not quite')).toBeInTheDocument()
    expect(screen.getByText('Two people.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    for (const word of ['We', 'are', 'ready.']) await user.click(screen.getByRole('button', { name: word }))
    await user.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText('Correct')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await user.click(screen.getByRole('radio', { name: 'are' }))
    await user.click(screen.getByRole('button', { name: 'Check' }))
    await user.click(screen.getByRole('button', { name: 'Finish' }))

    expect(await screen.findByText('50%')).toBeInTheDocument()
    expect(JSON.parse(window.localStorage.getItem('tedor:guest-lessons') ?? '{}')).toEqual({ one: 50 })
    expect(calls.some((call) => call.method === 'POST')).toBe(false)
  })

  it('does not contact YouTube until the learner presses play', async () => {
    const user = userEvent.setup()
    const { container } = open('/learn/one', '/learn/:slug', <LessonPage />)
    await user.click(await screen.findByRole('button', { name: 'Watch' }))
    expect(container.querySelector('iframe')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Play video: A video' }))
    expect(container.querySelector('iframe')?.getAttribute('src')).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/abcdefghijk/)
  })
})

describe('the course page', () => {
  it('shows progress and hands a guest’s lessons over after signing in', async () => {
    signedIn = true
    window.localStorage.setItem('tedor:guest-lessons', JSON.stringify({ one: 70 }))
    open('/learn', '/learn', <LearnPage />)
    expect(await screen.findByText('Best score 80%')).toBeInTheDocument()
    expect(screen.getByText('days in a row')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Review 2 questions' })).toHaveAttribute('href', '/learn/review')
    expect(screen.getByText('Next lesson').closest('a')).toHaveAttribute('href', '/learn/two')
    expect(calls.find((call) => call.method === 'POST')).toMatchObject({ path: '/api/learning/lessons/one/complete', body: { score: 70 } })
    expect(window.localStorage.getItem('tedor:guest-lessons')).toBeNull()
  })
})

describe('an exam', () => {
  async function start(user: ReturnType<typeof userEvent.setup>) {
    open('/exams/mini', '/exams/:slug', <ExamPage />)
    await user.click(await screen.findByRole('button', { name: 'Start' }))
    await screen.findByRole('timer')
  }

  it('runs part by part, keeps essays on the device and explains the answers', async () => {
    const user = userEvent.setup()
    await start(user)
    await user.click(screen.getByRole('radio', { name: 'x' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.click(screen.getByRole('button', { name: 'Finish this part' }))
    expect(screen.getByText(/1 question has no answer/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Keep working' }))
    await user.type(screen.getByRole('textbox'), 'tow')
    await user.click(screen.getByRole('button', { name: 'Finish this part' }))

    await user.type(await screen.findByRole('textbox', { name: 'Essay' }), 'My private essay')
    await user.click(screen.getByRole('button', { name: 'Finish the exam' }))
    expect(await screen.findByText('50%')).toBeInTheDocument()

    const sent = calls.find((call) => call.method === 'POST')
    expect(sent?.body.answers).toEqual({ a: 'x', b: 'tow' })
    expect(screen.getByText('It is two.')).toBeInTheDocument()
    expect(screen.queryByText('Because x.')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Show all 2' }))
    expect(screen.getByText('Because x.')).toBeInTheDocument()
    expect(screen.getByText('My private essay')).toBeInTheDocument()
    expect(screen.getByText('A model essay.')).toBeInTheDocument()
    expect(window.localStorage.getItem('tedor:exam:mini')).toBeNull()
  })

  it('can be continued after the page is closed', async () => {
    const user = userEvent.setup()
    await start(user)
    await user.click(screen.getByRole('radio', { name: 'y' }))
    const saved = JSON.parse(window.localStorage.getItem('tedor:exam:mini') ?? '{}')
    expect(saved.answers).toEqual({ a: 'y' })
    document.body.innerHTML = ''
    open('/exams/mini', '/exams/:slug', <ExamPage />)
    await user.click(await screen.findByRole('button', { name: 'Continue your exam' }))
    expect(await screen.findByRole('radio', { name: 'y' })).toBeChecked()
  })

  it('moves on by itself when the time is up, and hands in the paper at the end', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await start(user)
    await user.click(screen.getByRole('radio', { name: 'x' }))
    await act(async () => void (await vi.advanceTimersByTimeAsync(61_000)))
    expect(screen.getByRole('textbox', { name: 'Essay' })).toBeInTheDocument()
    expect(screen.getByRole('timer')).toHaveTextContent(/^(1:00|0:5\d)$/)
    await act(async () => void (await vi.advanceTimersByTimeAsync(61_000)))
    await waitFor(() => expect(screen.getByText('50%')).toBeInTheDocument())
    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1)
  })
})

describe('word sprint', () => {
  it('counts right answers and ends after a minute', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    open('/learn/practice', '/learn/practice', <PracticeGamesPage />)
    await user.click(await screen.findByRole('button', { name: 'Play Word sprint' }))
    const game = screen.getByRole('region', { name: 'Word sprint' })
    for (let i = 0; i < 3; i += 1) {
      const word = within(game).getByText(/^[a-e]$/).textContent
      await user.click(within(game).getByRole('button', { name: `means ${word}` }))
    }
    expect(within(game).getByText('3 right')).toBeInTheDocument()
    await act(async () => void (await vi.advanceTimersByTimeAsync(61_000)))
    expect(await screen.findByText('A new personal best!')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play again' })).toBeInTheDocument()
  })
})
