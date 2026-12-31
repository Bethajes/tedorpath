import { Link } from 'react-router-dom'

import { Container } from '@/components/layout/PageShell'

const SERVICES: [string, string, string][] = [
  ['Online lessons', 'Learn with a tutor from any country, at a time that suits you both.', '/online-tutoring'],
  ['Lessons in person', 'Find tutors by city and arrange lessons near you.', '/tutors?mode=IN_PERSON'],
  ['School subjects', 'Mathematics, physics, chemistry, biology and English.', '/subjects'],
  ['Exam preparation', 'Work towards a school, university or language exam.', '/subjects/exam-preparation'],
  ['Programming and technology', 'Start coding, or get help with a course or project.', '/subjects/programming'],
  ['University courses', 'Support with a specific course or module.', '/subjects/university-course'],
]

/** What a visitor can actually get, each linked to where they get it. */
export function ServicesSection() {
  return (
    <section className="section-y" aria-labelledby="services-heading">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="services-heading" className="text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
            What you can learn, and how
          </h2>
          <Link to="/services" className="font-medium text-brand-700 underline underline-offset-4 hover:text-brand-800">
            Explore our services
          </Link>
        </div>
        <ul className="mt-9 grid gap-px overflow-hidden rounded-2xl border border-ink-200 bg-ink-200 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map(([title, text, to]) => (
            <li key={title} className="bg-white">
              <Link to={to} className="block h-full p-6 transition-colors hover:bg-brand-50/60">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 text-ink-600">{text}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
