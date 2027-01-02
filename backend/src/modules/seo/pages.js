import { countryName, countrySlug, resolveCountry } from '../../lib/countries.js'
import { prisma } from '../../lib/prisma.js'
import { publishedArticles } from '../content/index.js'
import { EXAMS } from '../learning/content/exams.js'
import { LESSONS, LEVELS, examSummary, findExam, findLesson } from '../learning/questions.js'
import { PUBLIC_PROFILE, getTutorById, listTutors } from '../tutors/service.js'

/**
 * Decides what each public URL is: its title, description, heading, copy,
 * whether search engines may index it, and its structured data.
 *
 * The HTML renderer, the sitemap and the React app all read from here, so they
 * cannot disagree. Statements are limited to what the database shows.
 */

/** Shorter introductions than this say too little to deserve a search result. */
export const MIN_BIO = 150
const MIN_COPY = 120

const STATIC = {
  '/': {
    title: 'Tedor Tutors | Find a tutor online or in person',
    description:
      'Tell Tedor Tutors what you want to learn and find a reviewed tutor for school, university, programming or exam preparation, online or in person.',
    heading: 'Find the right tutor',
  },
  '/about': {
    title: 'About Tedor Tutors',
    description: 'How Tedor Tutors connects students and parents with tutors in Ethiopia and online, and how tutor profiles are reviewed.',
    heading: 'About Tedor Tutors',
  },
  '/how-it-works': {
    title: 'How Tedor Tutors works',
    description: 'Tell us what you need, we look for a tutor who fits, and you start learning. What happens at each step of requesting a tutor.',
    heading: 'How it works',
  },
  '/services': {
    title: 'Tutoring services | Tedor Tutors',
    description: 'One-to-one tutoring by subject and level, online or in person: primary school, high school, university and adult learning.',
    heading: 'Tutoring services',
    service: 'One-to-one tutoring',
  },
  '/online-tutoring': {
    title: 'Online tutoring | Tedor Tutors',
    description: 'Learn online with a tutor wherever you live. See tutors who teach online and compare their subjects, languages and rates.',
    heading: 'Online tutoring',
    service: 'Online tutoring',
    list: { mode: 'ONLINE' },
  },
  '/tutors': {
    title: 'Find a tutor | Tedor Tutors',
    description: 'Search reviewed tutors by subject, level, country, city, language, price and availability.',
    heading: 'Find a tutor',
    list: {},
  },
  '/subjects': {
    title: 'Subjects | Tedor Tutors',
    description: 'Browse every subject you can find a tutor for on Tedor Tutors.',
    heading: 'Subjects',
  },
  '/become-a-tutor': {
    title: 'Become a tutor | Tedor Tutors',
    description: 'Apply to teach with Tedor Tutors. Create a profile, choose your subjects and rate, and our team will review your application.',
    heading: 'Become a tutor',
  },
  '/request-tutor': {
    title: 'Request a tutor | Tedor Tutors',
    description: 'Describe what you need help with and the Tedor Tutors team will look for a tutor who fits.',
    heading: 'Request a tutor',
  },
  '/faq': {
    title: 'Frequently asked questions | Tedor Tutors',
    description: 'Answers for students, parents and tutors about finding a tutor, applying to teach, and how Tedor Tutors works.',
    heading: 'Frequently asked questions',
  },
  '/contact': {
    title: 'Contact Tedor Tutors',
    description: 'Send a message to the Tedor Tutors team about finding a tutor, teaching, or tutoring for your school or organization.',
    heading: 'Contact us',
  },
  '/learn': {
    title: 'Learn English free, from beginner to upper-intermediate | Tedor Tutors',
    description: 'Free English lessons with video, vocabulary, listening and practice exercises. Find your level and learn step by step from A1 to B2.',
    heading: 'Learn English',
  },
  '/learn/practice': {
    title: 'English practice games | Tedor Tutors',
    description: 'Quick English games: match words with meanings, build sentences and type what you hear. Free, with no account needed.',
    heading: 'Practice games',
  },
  '/exams': {
    title: 'Mock exams: Grade 6, 8 and 12, SAT, IELTS, TOEFL, Duolingo | Tedor Tutors',
    description: 'Timed practice exams with answers explained: Ethiopian Grade 6, Grade 8 and Grade 12 subjects, and SAT, IELTS, TOEFL and Duolingo English Test practice.',
    heading: 'Practice exams',
  },
  '/articles': {
    title: 'Learning articles | Tedor Tutors',
    description: 'Articles about studying, exams and working with a tutor from Tedor Tutors.',
    heading: 'Articles',
  },
}

/** Real screens that belong to one person. They load, but are never indexed. */
const PRIVATE = /^\/(admin|dashboard|tutor|account|notifications|login|register|forgot-password|reset-password|verify-email)(\/|$)/

const truncate = (text, max) => {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`
}

export const isIndexableTutor = (tutor) =>
  Boolean(tutor.bio?.trim().length >= MIN_BIO && tutor.subjects.length > 0 && tutor.headline)

const crumbs = (...items) => [{ name: 'Home', path: '/' }, ...items]
const missing = { status: 404, index: false, title: 'Page not found | Tedor Tutors', description: '', heading: 'Page not found', breadcrumbs: [] }

/**
 * @param {string} path decoded path without a query string
 * @param {object} [options]
 * @param {boolean} [options.filtered] the URL carries search filters
 */
export async function resolvePage(path, { filtered = false } = {}) {
  if (PRIVATE.test(path)) {
    return { status: 200, index: false, title: 'Tedor Tutors', description: '', heading: '', breadcrumbs: [] }
  }

  const [base, custom] = await Promise.all([describe(path), prisma.pageContent.findUnique({ where: { path } })])
  if (base.redirect || base.status === 404) return base

  const page = { status: 200, index: true, breadcrumbs: [], ...base }
  if (custom) {
    page.title = custom.metaTitle || page.title
    page.description = custom.metaDescription || page.description
    page.heading = custom.heading || page.heading
    page.body = custom.body || page.body
    // Written copy makes a place or subject worth indexing before it has tutors.
    if (custom.body?.length >= MIN_COPY && page.thin) page.index = true
  }
  // Every filter combination shows the same tutors in another order.
  if (filtered) page.index = false
  return page
}

async function describe(path) {
  if (STATIC[path]) {
    const { list, ...page } = STATIC[path]
    return {
      ...page,
      breadcrumbs: path === '/' ? [] : crumbs({ name: page.heading, path }),
      ...(list && { tutors: (await listTutors({ ...list, limit: 24 })).items }),
      ...(path === '/subjects' && { links: await subjectLinks() }),
      ...(path === '/' && { links: await subjectLinks() }),
      ...(path === '/learn' && { links: LESSONS.map((l) => ({ name: `${l.level}: ${l.title} (${l.grammar})`, path: `/learn/${l.slug}` })) }),
      ...(path === '/exams' && { links: EXAMS.map((e) => ({ name: examName(e), path: `/exams/${e.slug}` })) }),
      ...(path === '/articles' && { links: await articleLinks() }),
      ...(path === '/faq' && {
        faqs: await prisma.faq.findMany({
          where: { published: true },
          select: { question: true, answer: true },
          orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
        }),
      }),
    }
  }

  const [section, first, second, ...rest] = path.split('/').filter(Boolean)
  if (rest.length > 0 || !first) return missing

  if (path === '/learn/review') return { index: false, title: 'Review | Tedor Tutors', description: '', heading: 'Review your mistakes' }
  if (section === 'learn' && !second) return lessonPage(first)
  if (section === 'exams' && !second) return examPage(first)
  if (section === 'subjects' && !second) return subjectPage(first)
  if (section === 'articles' && !second) return articlePage(first)
  if (section === 'tutors') {
    const code = resolveCountry(first)
    if (second) return code && countrySlug(code) === first ? cityPage(code, second) : missing
    if (code && countrySlug(code) === first) return countryPage(code)
    return tutorPage(first)
  }
  return missing
}

const GRADE = { 'grade-6': 'Grade 6', 'grade-8': 'Grade 8', 'grade-12': 'Grade 12' }
const examName = (exam) => (GRADE[exam.group] ? `${GRADE[exam.group]} ${exam.title}` : exam.title)

function lessonPage(slug) {
  const lesson = findLesson(slug)
  if (!lesson) return missing
  const level = LEVELS.find((item) => item.id === lesson.level)
  return {
    title: `${lesson.title}: ${lesson.grammar} | English ${lesson.level}`,
    description: truncate(`${lesson.goal} A free ${level.name.toLowerCase()} English lesson on ${lesson.grammar}, with a video, new words and exercises.`, 165),
    heading: lesson.title,
    body: lesson.explain.map((item) => `${item.heading}. ${item.text} ${item.examples.join(' ')}`).join('\n\n'),
    breadcrumbs: crumbs({ name: 'Learn English', path: '/learn' }, { name: lesson.title, path: `/learn/${slug}` }),
  }
}

function examPage(slug) {
  const exam = findExam(slug)
  if (!exam) return missing
  const { minutes, questions, summary, real, ours } = examSummary(exam)
  const name = examName(exam)
  return {
    title: `${name}${GRADE[exam.group] ? ' mock exam' : ''} | Tedor Tutors`,
    description: truncate(`${summary} ${questions} questions in ${minutes} minutes, marked at once with every answer explained. Free.`, 165),
    heading: name,
    body: [summary, real, ours].filter(Boolean).join('\n\n'),
    breadcrumbs: crumbs({ name: 'Practice exams', path: '/exams' }, { name, path: `/exams/${slug}` }),
  }
}

async function subjectLinks() {
  const rows = await prisma.subject.findMany({
    where: { active: true },
    select: { name: true, slug: true },
    orderBy: { name: 'asc' },
  })
  return rows.map((row) => ({ name: row.name, path: `/subjects/${row.slug}` }))
}

async function articleLinks() {
  const rows = await prisma.article.findMany({
    where: publishedArticles(),
    select: { title: true, slug: true },
    orderBy: { publishedAt: 'desc' },
    take: 50,
  })
  return rows.map((row) => ({ name: row.title, path: `/articles/${row.slug}` }))
}

const plural = (count) => `${count} reviewed tutor${count === 1 ? '' : 's'}`

async function subjectPage(slug) {
  const subject = await prisma.subject.findFirst({ where: { slug, active: true } })
  if (!subject) return missing
  const { items, pagination } = await listTutors({ subject: slug, limit: 24 })
  const thin = pagination.total === 0
  return {
    title: `${subject.name} tutors | Tedor Tutors`,
    description: truncate(
      thin
        ? `Looking for a ${subject.name} tutor? Tell Tedor Tutors what you need and our team will look for one.`
        : `Compare ${plural(pagination.total)} for ${subject.name}, online or in person. ${subject.description ?? ''}`,
      165,
    ),
    heading: `${subject.name} tutors`,
    body: subject.description,
    service: `${subject.name} tutoring`,
    breadcrumbs: crumbs({ name: 'Subjects', path: '/subjects' }, { name: subject.name, path: `/subjects/${slug}` }),
    tutors: items,
    thin,
    index: !thin,
  }
}

/** Facts drawn from the tutors listed, so every place reads differently. */
function placeSummary(place, tutors, total) {
  if (total === 0) return null
  const names = (pick) => [...new Set(tutors.flatMap(pick))].slice(0, 6)
  const list = new Intl.ListFormat('en', { type: 'conjunction' })
  const subjects = names((t) => t.subjects.map((s) => s.name))
  const languages = names((t) => t.languages)
  const online = tutors.filter((t) => t.teachingMode !== 'IN_PERSON').length
  return [
    `There ${total === 1 ? 'is' : 'are'} ${plural(total)} in ${place}.`,
    subjects.length > 0 && `Subjects include ${list.format(subjects)}.`,
    languages.length > 0 && `Lessons are offered in ${list.format(languages)}.`,
    online > 0 && 'Some tutors here also teach online.',
  ]
    .filter(Boolean)
    .join(' ')
}

async function countryPage(code) {
  const name = countryName(code)
  const slug = countrySlug(code)
  const [{ items, pagination }, cities] = await Promise.all([
    listTutors({ country: code, limit: 24 }),
    prisma.tutorProfile.groupBy({
      by: ['citySlug'],
      where: { ...PUBLIC_PROFILE, countryCode: code, citySlug: { not: null } },
      _max: { city: true },
    }),
  ])
  const thin = pagination.total === 0
  return {
    title: `Tutors in ${name} | Tedor Tutors`,
    description: thin
      ? `Looking for a tutor in ${name}? Tell Tedor Tutors what you need, or learn online.`
      : `Compare ${plural(pagination.total)} in ${name} by subject, level, language and price.`,
    heading: `Tutors in ${name}`,
    body: placeSummary(name, items, pagination.total),
    place: { countryCode: code, country: name, countrySlug: slug },
    breadcrumbs: crumbs({ name: 'Tutors', path: '/tutors' }, { name, path: `/tutors/${slug}` }),
    links: cities.map((c) => ({ name: `Tutors in ${c._max.city}`, path: `/tutors/${slug}/${c.citySlug}` })),
    tutors: items,
    thin,
    index: !thin,
  }
}

async function cityPage(code, citySlug) {
  const { items, pagination } = await listTutors({ country: code, city: citySlug, limit: 24 })
  // With no tutor there is nothing to show that this is a real city.
  if (pagination.total === 0) return missing
  const city = items[0].city
  const country = countryName(code)
  const base = `/tutors/${countrySlug(code)}`
  return {
    title: `Tutors in ${city}, ${country} | Tedor Tutors`,
    description: `Compare ${plural(pagination.total)} in ${city}, ${country} by subject, level, language and price.`,
    heading: `Tutors in ${city}`,
    body: placeSummary(city, items, pagination.total),
    place: { countryCode: code, country, countrySlug: countrySlug(code), city, citySlug },
    breadcrumbs: crumbs(
      { name: 'Tutors', path: '/tutors' },
      { name: country, path: base },
      { name: city, path: `${base}/${citySlug}` },
    ),
    tutors: items,
  }
}

async function tutorPage(idOrSlug) {
  const tutor = await getTutorById(idOrSlug)
  if (!tutor) return missing
  if (tutor.slug !== idOrSlug) return { redirect: `/tutors/${tutor.slug}` }
  const place = [tutor.city, tutor.country].filter(Boolean).join(', ')
  const subjects = tutor.subjects.map((s) => s.name).join(', ')
  return {
    title: truncate(`${tutor.displayName}, ${subjects} tutor`, 52) + ' | Tedor Tutors',
    description: truncate([tutor.headline, place && `Based in ${place}`, tutor.bio].filter(Boolean).join('. '), 165),
    heading: tutor.displayName,
    tutor,
    image: tutor.profilePhotoUrl,
    breadcrumbs: crumbs({ name: 'Tutors', path: '/tutors' }, { name: tutor.displayName, path: `/tutors/${tutor.slug}` }),
    index: isIndexableTutor(tutor),
  }
}

async function articlePage(slug) {
  const article = await prisma.article.findFirst({ where: { slug, ...publishedArticles() } })
  if (!article) return missing
  return {
    title: article.metaTitle || `${truncate(article.title, 52)} | Tedor Tutors`,
    description: article.metaDescription || truncate(article.excerpt, 165),
    heading: article.title,
    article,
    breadcrumbs: crumbs({ name: 'Articles', path: '/articles' }, { name: article.title, path: `/articles/${slug}` }),
  }
}

export const STATIC_PATHS = Object.keys(STATIC)
