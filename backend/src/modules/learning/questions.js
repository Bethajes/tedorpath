import { createHash } from 'node:crypto'

import { EXAMS } from './content/exams.js'
import { A } from './content/lessons-a.js'
import { B } from './content/lessons-b.js'
import { randomFrom } from './random.js'

/** Turns the written content into questions, builds exam papers and marks them. */

const idOf = (text) => createHash('sha256').update(text).digest('hex').slice(0, 12)
const seedOf = (id) => Number.parseInt(id.slice(0, 8), 16)
/** These answers always appear in the same order. */
const FIXED = [['True', 'False', 'Not Given'], ['Yes', 'No']]

function orderOptions(options, random) {
  const fixed = FIXED.find((list) => list.length === options.length && options.every((option) => list.includes(option)))
  if (options.every((option) => /^[A-E]$/.test(option))) return [...options].sort()
  return fixed ?? random.shuffle(options)
}

/** One line of content. The stored order puts the right answer first. */
export function parseLine(line) {
  const id = idOf(line)
  if (line.startsWith('> ')) {
    const sentence = line.slice(2)
    return { id, type: 'build', q: 'Put the words in order.', answers: [sentence], words: randomFrom(seedOf(id)).shuffle(sentence.split(' ')) }
  }
  if (line.startsWith('" ')) return { id, type: 'dictation', q: 'Listen and type what you hear.', say: line.slice(2), answers: [line.slice(2)] }

  const parts = line.split(' | ').map((part) => part.trim())
  if (line.startsWith('? ')) {
    return { id, type: 'text', q: parts[0].slice(2), answers: parts[1].split(' / '), why: parts[2] }
  }
  const say = parts.at(-1).startsWith('say=') ? parts.pop().slice(4) : undefined
  const why = parts.pop()
  const [q, right, ...wrong] = parts
  return { id, type: 'choice', q, right, wrong, why, ...(say && { say }) }
}
const parseAll = (text) => text.split('\n').filter(Boolean).map(parseLine)

/** A multiple-choice question with its options in place. */
function seat(question, random) {
  if (question.type !== 'choice') return question
  const { right, wrong, ...rest } = question
  const options = orderOptions([right, ...wrong], random)
  return { ...rest, options, answers: [right] }
}

/** Gives a generated question exactly three different wrong answers. */
function threeWrong(right, wrong) {
  const unique = [...new Set(wrong)].filter((option) => option !== right)
  for (let step = 2; unique.length < 3; step += 1) {
    const other = right.replace(/\d+/, (digits) => String(Number(digits) + step))
    if (other !== right && !unique.includes(other)) unique.push(other)
  }
  return unique.slice(0, 3)
}

// --- Lessons ------------------------------------------------------------------

export const LEVELS = [
  { id: 'A1', name: 'Beginner', text: 'First words and simple sentences.' },
  { id: 'A2', name: 'Elementary', text: 'Everyday situations, past and future.' },
  { id: 'B1', name: 'Intermediate', text: 'Stories, opinions and experiences.' },
  { id: 'B2', name: 'Upper-intermediate', text: 'Study, work and exam English.' },
]

export const LESSONS = [...A, ...B].map((lesson, index, all) => ({
  slug: lesson.slug,
  level: lesson.level,
  title: lesson.title,
  grammar: lesson.grammar,
  goal: lesson.goal,
  video: { id: lesson.video[0], title: lesson.video[1], channel: lesson.video[2] },
  explain: lesson.explain.map(([heading, text, examples]) => ({ heading, text, examples })),
  mistake: { wrong: lesson.mistake[0], right: lesson.mistake[1] },
  words: lesson.words.split('\n').map((line) => {
    const [word, meaning, example] = line.split(' = ')
    return { word, meaning, example }
  }),
  practise: parseAll(lesson.practise).map((question) => seat(question, randomFrom(seedOf(question.id)))),
  speak: lesson.speak,
  write: { prompt: lesson.write[0], model: lesson.write[1] },
  next: all[index + 1]?.slug ?? null,
}))
const lessonBySlug = new Map(LESSONS.map((lesson) => [lesson.slug, lesson]))
export const findLesson = (slug) => lessonBySlug.get(slug)

/** Every lesson question by id, for reviewing mistakes later. */
export const LESSON_QUESTIONS = new Map(
  LESSONS.flatMap((lesson) => lesson.practise.map((question) => [question.id, { ...question, lesson: lesson.slug, lessonTitle: lesson.title }])),
)

/** Words and sentences for the practice games. */
export const GAME_POOL = LEVELS.map(({ id }) => {
  const lessons = LESSONS.filter((lesson) => lesson.level === id)
  const sentences = lessons.flatMap((lesson) => lesson.practise.filter((q) => q.type === 'build' || q.type === 'dictation').map((q) => q.answers[0]))
  return { level: id, words: lessons.flatMap((lesson) => lesson.words), sentences }
})

// --- Exams --------------------------------------------------------------------

const bank = (levels) =>
  [...A, ...B].filter((lesson) => levels.includes(lesson.level)).flatMap((lesson) => parseAll(lesson.practise)).filter((q) => q.type === 'choice')

const parsed = new Map()
const cached = (key, make) => parsed.get(key) ?? parsed.set(key, make()).get(key)

/** `place` keeps ids apart when two sections use the same kind of question. */
function partQuestions(part, random, place) {
  if (part.questions) {
    const questions = cached(part.questions, () => parseAll(part.questions))
    if (part.repeat) return questions.map((q) => ({ id: q.id, type: 'speak', q: 'Listen, then repeat the sentence aloud.', say: q.say, seconds: 15, prep: 0, tips: [] }))
    return questions.map((question) => seat(question, random))
  }
  if (part.tasks) {
    return part.tasks.map((task) =>
      task.write
        ? { id: idOf(task.write), type: 'write', q: task.write, words: task.words, minutes: task.minutes, tips: task.tips, model: task.model }
        : { id: idOf(task.speak), type: 'speak', q: task.speak, seconds: task.seconds, prep: task.prep, tips: task.tips })
  }
  if (part.words) {
    const all = [...part.words.real.map((word) => [word, 'Yes']), ...part.words.fake.map((word) => [word, 'No'])]
    return random.shuffle(all).slice(0, part.count).map(([word, answer]) => ({
      id: idOf(`word:${word}`), type: 'choice', q: `Is “${word}” a real English word?`, options: ['Yes', 'No'], answers: [answer],
      why: answer === 'Yes' ? `“${word}” is a real word.` : `“${word}” does not exist. It only looks like English.`,
    }))
  }
  if (part.generate) {
    // Every kind of question appears before any kind comes back.
    const kinds = []
    while (kinds.length < part.count) kinds.push(...random.shuffle(part.generate))
    const seen = new Set()
    return kinds.slice(0, part.count).map((kind, index) => {
      let made = kind(random)
      for (let tries = 0; seen.has(made[0]) && tries < 20; tries += 1) made = kind(random)
      seen.add(made[0])
      const [q, right, wrong, why] = made
      return { id: `g${place}-${index}-${kind.name}`, type: 'choice', q, options: random.shuffle([right, ...threeWrong(right, wrong)]), answers: [right], why }
    })
  }
  const pool = part.lessons ? cached(part.lessons.join(), () => bank(part.lessons)) : cached(part.draw, () => parseAll(part.draw))
  return random.shuffle(pool).slice(0, part.count).map((question) => seat(question, random))
}

const examBySlug = new Map(EXAMS.map((exam) => [exam.slug, exam]))
export const findExam = (slug) => examBySlug.get(slug)
export const SCORED = new Set(['choice', 'text', 'build', 'dictation'])

/** The full paper, with answers. Never send this to a browser before marking. */
export function buildPaper(exam, seed) {
  const random = randomFrom(seed)
  return exam.sections.map((section, number) => ({
    title: section.title,
    minutes: section.minutes,
    parts: section.parts.map((part) => ({
      title: part.title ?? null,
      passage: part.passage?.[1] ? { title: part.passage[0], text: part.passage[1] } : null,
      audio: part.audio ?? null,
      questions: partQuestions(part, random, number),
    })),
  }))
}

export function examSummary(exam) {
  const questions = buildPaper(exam, 1).flatMap((section) => section.parts.flatMap((part) => part.questions))
  return {
    slug: exam.slug, group: exam.group, stream: exam.stream ?? null, title: exam.title, summary: exam.summary,
    real: exam.real ?? null, ours: exam.ours, mark: exam.mark ?? null,
    minutes: exam.sections.reduce((sum, section) => sum + section.minutes, 0),
    questions: questions.filter((q) => SCORED.has(q.type)).length,
    tasks: questions.filter((q) => !SCORED.has(q.type)).length,
    sections: exam.sections.map(({ title, minutes }) => ({ title, minutes })),
  }
}

/** Removes everything that would give an answer away. */
export const withoutAnswers = (paper) =>
  paper.map((section) => ({
    ...section,
    parts: section.parts.map((part) => ({
      ...part,
      questions: part.questions.map(({ answers: _answers, why: _why, model: _model, ...question }) => question),
    })),
  }))

/** Ignores capitals, punctuation and the style of apostrophes, which are not what is being tested. */
export const normalise = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[.,!?;:"“”()]/g, (mark, at, whole) => (/[.,:]/.test(mark) && /\d/.test(whole[at - 1] ?? '') && /\d/.test(whole[at + 1] ?? '') ? mark : ' '))
    .replace(/\s+/g, ' ')
    .trim()

export const isCorrect = (question, answer) => {
  if (question.type === 'choice') return question.answers.includes(answer)
  const given = normalise(answer)
  return given !== '' && question.answers.some((right) => normalise(right) === given)
}

export function markPaper(paper, answers) {
  const sections = paper.map((section) => {
    const parts = section.parts.map((part) => ({
      ...part,
      questions: part.questions.map((question) => {
        const given = typeof answers[question.id] === 'string' ? answers[question.id] : ''
        return SCORED.has(question.type) ? { ...question, given, correct: isCorrect(question, given) } : { ...question, given }
      }),
    }))
    const scored = parts.flatMap((part) => part.questions).filter((q) => SCORED.has(q.type))
    return { ...section, parts, score: scored.filter((q) => q.correct).length, total: scored.length }
  })
  const score = sections.reduce((sum, section) => sum + section.score, 0)
  const total = sections.reduce((sum, section) => sum + section.total, 0)
  return { score, total, percent: total ? Math.round((score / total) * 100) : null, sections }
}
