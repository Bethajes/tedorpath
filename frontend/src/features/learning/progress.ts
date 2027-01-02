import { useEffect, useSyncExternalStore } from 'react'

import { useAuth } from '@/features/auth/useAuth'
import { getJson, postJson } from '@/lib/api'

import { readLocal, writeLocal } from './local'
import type { Progress } from './types'

/**
 * What the learner has done.
 *
 * Signed in, it lives on the server. A guest's finished lessons are kept in
 * this browser and handed over the first time they sign in.
 */
interface State { owner: string | null; progress: Progress | null }

let state: State = { owner: null, progress: null }
const listeners = new Set<() => void>()
function set(next: State) {
  state = next
  for (const listener of listeners) listener()
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const GUEST = 'guest-lessons'
const guestProgress = (): Progress => ({
  xp: 0, todayXp: 0, goal: 50, streak: 0, week: [], attempts: [], reviewDue: 0, lessons: readLocal<Record<string, number>>(GUEST) ?? {},
})

async function load(owner: string) {
  const waiting = readLocal<Record<string, number>>(GUEST)
  if (waiting) {
    writeLocal(GUEST, null)
    for (const [slug, score] of Object.entries(waiting)) {
      await postJson(`/api/learning/lessons/${slug}/complete`, { score, missed: [], known: [] }).catch(() => undefined)
    }
  }
  const progress = await getJson<Progress>('/api/learning/me').catch(() => null)
  if (state.owner === owner) set({ owner, progress })
}

export function useProgress() {
  const { status, user } = useAuth()
  const current = useSyncExternalStore(subscribe, () => state)
  const owner = status === 'authenticated' ? (user?.id ?? null) : status === 'anonymous' ? 'guest' : null

  useEffect(() => {
    if (!owner || state.owner === owner) return
    if (owner === 'guest') return set({ owner, progress: guestProgress() })
    set({ owner, progress: null })
    void load(owner)
  }, [owner])

  return { signedIn: status === 'authenticated', known: status !== 'unknown', progress: current.owner === owner ? current.progress : null }
}

interface Saved { earned: number; progress: Progress }
async function save(path: string, body: unknown) {
  const saved = await postJson<Saved>(path, body)
  set({ ...state, progress: saved.progress })
  return saved.earned
}

export async function saveLesson(signedIn: boolean, slug: string, body: { score: number; missed: string[]; known: string[] }) {
  if (signedIn) return save(`/api/learning/lessons/${slug}/complete`, body)
  const lessons = readLocal<Record<string, number>>(GUEST) ?? {}
  writeLocal(GUEST, { ...lessons, [slug]: Math.max(lessons[slug] ?? 0, body.score) })
  set({ owner: 'guest', progress: guestProgress() })
  return 0
}
export const saveReview = (body: { missed: string[]; known: string[] }) => save('/api/learning/review', body)
export const saveGame = (score: number) => save('/api/learning/games', { score })
/** After an exam the server has new points and a new result to show. */
export const refreshProgress = () => {
  if (state.owner && state.owner !== 'guest') void load(state.owner)
}
export const resetProgress = () => set({ owner: null, progress: null })
