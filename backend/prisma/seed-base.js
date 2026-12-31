/**
 * Reference data a real deployment needs: subjects and starter FAQs.
 *
 *   npm run db:seed:base
 *
 * Safe in production and safe to repeat. It only adds what is missing and never
 * overwrites something an administrator has edited. Demo tutors are separate,
 * in seed.js, which refuses to run in production.
 */
import { toSlug } from '../src/lib/slug.js'
import { closePrisma, prisma } from '../src/lib/prisma.js'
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

try {
  for (const { name, category, description } of SUBJECT_SEEDS) {
    const slug = toSlug(name)
    await prisma.subject.upsert({ where: { slug }, update: {}, create: { name, slug, category, description } })
  }
  if ((await prisma.faq.count()) === 0) {
    await prisma.faq.createMany({
      data: FAQS.map(([category, question, answer], sortOrder) => ({ category, question, answer, sortOrder })),
    })
  }
  console.log(`Ready: ${await prisma.subject.count()} subjects, ${await prisma.faq.count()} FAQs.`)
} catch (error) {
  console.error('Seeding failed:', error)
  process.exitCode = 1
} finally {
  await closePrisma()
}
