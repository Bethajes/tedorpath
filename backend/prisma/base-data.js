import { toSlug } from '../src/lib/slug.js'
import { prisma } from '../src/lib/prisma.js'
import {
  COUNTRIES,
  CURRENCIES,
  EDUCATION_LEVELS,
  EDUCATION_SYSTEMS,
  LEARNING_GOALS,
  MARKETS,
} from './onboardingConfigData.js'
import { SUBJECT_SEEDS } from './subjects.js'

const FAQS = [
  ['Students and parents', 'How do I find a tutor?', 'Search the tutor directory by subject, level, country, city, language or price, and open a profile to read more. If you would rather not search, send a tutor request and our team will look for someone who fits.'],
  ['Students and parents', 'Do I need an account to request a tutor?', 'No. You can send a request without an account. If you create one first, you can follow the progress of your request and receive updates.'],
  ['Students and parents', 'Can I request a tutor for my child?', 'Yes. Create a parent account, add your child, and choose them when you send a request. You can add more than one child.'],
  ['Students and parents', 'Can lessons be online?', 'Yes. Each tutor says whether they teach online, in person, or both, and you can filter by this.'],
  ['Students and parents', 'What happens after I send a request?', 'Our team reviews it and looks for a suitable tutor. When a tutor accepts, they receive your contact details so you can arrange the first lesson together.'],
  ['Tutors', 'How do I become a tutor?', 'Create an account, complete your tutor profile and submit it. Our team reviews every application before a profile becomes public.'],
  ['Tutors', 'Who can see my documents?', 'Only you and the Tedor Tutors administrators who review applications. Documents never appear on your public profile.'],
  ['Tutors', 'Will my phone number be public?', 'No. Your phone number and email address are not shown on your public profile.'],
  ['Trust and safety', 'What does the verified badge mean?', 'It means our team has checked the documents a tutor provided to support their profile. Tutors without the badge have had their profile reviewed, but their documents have not been confirmed.'],
]

/**
 * What the request wizard and the prices need: currencies, markets, countries,
 * curricula and learning goals.
 *
 * Only adds rows that are missing. Renaming a level, hiding a country or changing
 * which subjects a level suggests in the database is never undone by a later run.
 */
async function seedWizardData() {
  const add = (model, rows) =>
    model.createMany({ data: rows.map((row, sortOrder) => ({ sortOrder, ...row })), skipDuplicates: true })

  await add(prisma.currency, CURRENCIES)
  await add(prisma.market, MARKETS)
  await add(prisma.learningGoal, LEARNING_GOALS)
  await prisma.educationSystem.createMany({ data: EDUCATION_SYSTEMS, skipDuplicates: true })

  const systems = new Map(
    (await prisma.educationSystem.findMany({ select: { id: true, code: true } })).map((row) => [row.code, row.id]),
  )
  const fallback = EDUCATION_SYSTEMS.find((system) => system.isDefault).code
  await add(
    prisma.country,
    COUNTRIES.map(({ educationSystemCode = fallback, ...country }) => ({
      ...country,
      educationSystemId: systems.get(educationSystemCode),
    })),
  )

  const known = new Set((await prisma.educationLevel.findMany({ select: { code: true } })).map((row) => row.code))
  const missing = EDUCATION_LEVELS.filter((level) => !known.has(level.code))
  if (missing.length === 0) return
  const subjects = new Map(
    (await prisma.subject.findMany({ select: { id: true, name: true } })).map((row) => [row.name, row.id]),
  )
  for (const { system, subjects: names, ...level } of missing) {
    await prisma.educationLevel.create({
      data: {
        ...level,
        sortOrder: EDUCATION_LEVELS.filter((other) => other.system === system).findIndex((other) => other.code === level.code),
        educationSystemId: systems.get(system),
        // A subject an administrator has renamed is simply not suggested.
        subjects: { create: names.filter((name) => subjects.has(name)).map((name) => ({ subjectId: subjects.get(name) })) },
      },
    })
  }
}

/** Adds missing subjects and wizard options, and starter FAQs when there are none. */
export async function seedBaseData() {
  await prisma.subject.createMany({
    data: SUBJECT_SEEDS.map((subject) => ({ ...subject, slug: toSlug(subject.name) })),
    skipDuplicates: true,
  })
  await seedWizardData()
  if ((await prisma.faq.count()) === 0) {
    await prisma.faq.createMany({
      data: FAQS.map(([category, question, answer], sortOrder) => ({ category, question, answer, sortOrder })),
    })
  }
}
