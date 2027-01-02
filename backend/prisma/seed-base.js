/**
 * Reference data a real deployment needs: subjects, currencies, countries,
 * curricula and starter FAQs.
 *
 *   npm run db:seed:base
 *
 * Safe in production and safe to repeat. It only adds what is missing and never
 * overwrites something an administrator has edited. Demo tutors are separate,
 * in seed.js, which refuses to run in production.
 */
import { closePrisma, prisma } from '../src/lib/prisma.js'
import { seedBaseData } from './base-data.js'

try {
  await seedBaseData()
  console.log(
    `Ready: ${await prisma.subject.count()} subjects, ${await prisma.country.count()} countries, ${await prisma.faq.count()} FAQs.`,
  )
} catch (error) {
  console.error('Seeding failed:', error)
  process.exitCode = 1
} finally {
  await closePrisma()
}
