export type QuestionType = 'choice' | 'text' | 'build' | 'dictation' | 'write' | 'speak'

export interface Question {
  id: string
  type: QuestionType
  q: string
  options?: string[]
  /** Tiles for a sentence to rebuild. */
  words?: string[] | number
  /** Read aloud by the browser. */
  say?: string
  answers?: string[]
  why?: string
  // Writing and speaking tasks
  minutes?: number
  seconds?: number
  prep?: number
  tips?: string[]
  model?: string
  // After marking
  given?: string
  correct?: boolean
  // In the review queue
  lesson?: string
  lessonTitle?: string
}

export interface LessonCard { slug: string; level: string; title: string; grammar: string; goal: string }
export interface Level { id: string; name: string; text: string }
export interface ExamInfo {
  slug: string
  group: string
  stream: string | null
  title: string
  summary: string
  real: string | null
  ours: string
  mark: string | null
  minutes: number
  questions: number
  tasks: number
  sections: { title: string; minutes: number }[]
}
export interface Catalog { levels: Level[]; lessons: LessonCard[]; groups: { id: string; title: string; text: string }[]; exams: ExamInfo[] }

export interface Word { word: string; meaning: string; example: string }
export interface Lesson extends LessonCard {
  video: { id: string; title: string; channel: string }
  explain: { heading: string; text: string; examples: string[] }[]
  mistake: { wrong: string; right: string }
  words: Word[]
  practise: Question[]
  speak: string
  write: { prompt: string; model: string }
  next: string | null
}

export type Line = [speaker: string, text: string]
export interface Part { title: string | null; passage: { title: string; text: string } | null; audio: Line[] | null; questions: Question[] }
export interface Section { title: string; minutes: number; parts: Part[] }
export interface ExamPaper extends ExamInfo { seed: number; paper: Section[] }
export interface ExamResult {
  score: number
  total: number
  percent: number | null
  earned: number
  saved: boolean
  sections: (Section & { score: number; total: number })[]
}

export interface Progress {
  xp: number
  todayXp: number
  goal: number
  streak: number
  week: { day: string; xp: number }[]
  lessons: Record<string, number>
  attempts: { id: string; examSlug: string; title: string; score: number; total: number; createdAt: string }[]
  reviewDue: number
}
export type GamePool = { level: string; words: Word[]; sentences: string[] }[]
