import { Link } from 'react-router-dom'

import { Container, PageShell } from '@/components/layout/PageShell'

/** Each line describes something the platform does today. */
const PRINCIPLES = [
  ['Reviewed profiles', 'Someone on our team reads every tutor application. A profile is public only after it is approved.'],
  ['Private by default', "A tutor's documents and phone number, and a family's contact details, are not public."],
  ['People do the matching', 'When you send a request, our team chooses who to ask. The tutor then decides whether to accept.'],
  ['Based in Ethiopia, open to everyone', 'We started with families and tutors in Ethiopia. Online lessons work from any country.'],
] as const

export function AboutPage() {
  return (
    <PageShell>
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-[-0.02em] text-ink-900 sm:text-4xl">
          About Tedor Tutors
        </h1>

        <div className="mt-6 flex flex-col gap-4 text-lg leading-relaxed text-ink-600">
          <p>
            Tedor Tutors connects students with tutors for personalized learning, online or in
            person.
          </p>
          <p>
            We keep the process simple. You share what you need help with, our team reviews your
            request, and we contact you to help you find a suitable tutor.
          </p>
          <p>
            Whether you are preparing for an exam, catching up on a subject, or building a new
            skill, tell us where you are and we will help you take the next step.
          </p>
        </div>

        <h2 className="mt-12 text-2xl font-bold">How we work</h2>
        <dl className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {PRINCIPLES.map(([title, text]) => (
            <div key={title}>
              <dt className="font-semibold text-ink-900">{title}</dt>
              <dd className="mt-1 leading-relaxed text-ink-600">{text}</dd>
            </div>
          ))}
        </dl>

        <section
          id="become-a-tutor"
          aria-labelledby="become-a-tutor-heading"
          className="mt-12 scroll-mt-28 rounded-2xl border border-ink-200 bg-ink-50 p-6 sm:p-8"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-700">
            For tutors
          </p>
          <h2
            id="become-a-tutor-heading"
            className="mt-3 text-2xl font-bold tracking-[-0.02em] text-ink-900"
          >
            Become a tutor
          </h2>
          <p className="mt-3 leading-relaxed text-ink-600">
            Applications are open. Create your profile, add your documents, and a person on our
            team will review it before it appears in the directory.
          </p>
          <Link
            to="/become-a-tutor"
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-brand-600 px-5 py-3 text-[0.95rem] font-medium text-white transition-colors hover:bg-brand-700"
          >
            Apply to teach
          </Link>
        </section>

        <div className="mt-12 rounded-2xl border border-brand-200 bg-brand-50/60 p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-ink-900">Ready to get started?</h2>
          <p className="mt-1.5 leading-relaxed text-ink-600">
            Send us a request and our team will take it from there.
          </p>
          <Link
            to="/request-tutor"
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-brand-600 px-5 py-3 text-[0.95rem] font-medium text-white transition-colors hover:bg-brand-700"
          >
            Find a Tutor
          </Link>
        </div>
      </Container>
    </PageShell>
  )
}
