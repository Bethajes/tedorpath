import { Container } from '@/components/layout/PageShell'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/sections/SectionHeading'

interface Milestone {
  title: string
  body: string
}

const MILESTONES: Milestone[] = [
  {
    title: '2014 E.C. — The Beginning',
    body:
      'Tedor Tutors was founded by two university students, Bethel Berihun and Abreham Bosha, with a shared vision for improving education.',
  },
  {
    title: 'Growing Our Reach',
    body: 'Expanded tutoring support for students from Kindergarten through Grade 12.',
  },
  {
    title: '1,000+ Students Tutored',
    body:
      'Over the years, Tedor Tutors has supported more than 1,000 students through personalized tutoring and academic guidance.',
  },
  {
    title: 'Student Achievement',
    body:
      'Students in Grades 6, 8, and 12 have achieved high examination scores, and students we have tutored have continued their education at leading Ethiopian universities.',
  },
]

export function AboutJourney() {
  return (
    <section id="our-journey" className="section-y bg-ink-50">
      <Container>
        <SectionHeading id="journey-heading" eyebrow="Our Journey">
          Our Journey So Far
        </SectionHeading>

        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {MILESTONES.map((milestone, index) => (
            <Reveal
              key={milestone.title}
              delay={index * 80}
              as="li"
              className="tt-card flex h-full flex-col rounded-2xl border border-ink-200 bg-white p-6"
            >
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-3 text-lg font-semibold tracking-[-0.01em] text-ink-900">
                {milestone.title}
              </h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-600">{milestone.body}</p>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  )
}
