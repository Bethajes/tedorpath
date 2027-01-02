import type { Question } from './types'

/** Must agree with normalise() in backend/src/modules/learning/questions.js. */
export const normalise = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[.,!?;:"“”()]/g, (mark: string, at: number, whole: string) =>
      /[.,:]/.test(mark) && /\d/.test(whole[at - 1] ?? '') && /\d/.test(whole[at + 1] ?? '') ? mark : ' ',
    )
    .replace(/\s+/g, ' ')
    .trim()

/** For lessons, where the answers are on the page. Exams are marked by the server. */
export function isCorrect(question: Question, answer: string) {
  const answers = question.answers ?? []
  if (question.type === 'choice') return answers.includes(answer)
  const given = normalise(answer)
  return given !== '' && answers.some((right) => normalise(right) === given)
}

export function shuffled<T>(list: readonly T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j] as T, copy[i] as T]
  }
  return copy
}
