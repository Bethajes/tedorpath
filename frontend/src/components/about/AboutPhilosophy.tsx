import { Container } from '@/components/layout/PageShell'
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/sections/SectionHeading'

import { ABOUT_IMAGES } from '@/content/aboutImages'

const FEATURES = [
  {
    title: 'Academic Excellence',
    body: 'Focused teaching, structured learning, and preparation tailored to each student\'s needs.',
  },
  {
    title: 'Personal Mentorship',
    body: 'Supportive relationships that help students develop confidence, discipline, and independent thinking.',
  },
  {
    title: 'Family Trust',
    body: 'Professional communication, commitment, and a genuine interest in every student\'s progress.',
  },
]

export function AboutPhilosophy() {
  return (
    <section className="section-y bg-white">
      <Container>
        <SectionHeading
          id="philosophy-heading"
          eyebrow="Our Teaching Philosophy"
          lede="At Tedor Tutors, great teaching goes beyond explaining lessons. We believe students learn best when they receive clear instruction, consistent encouragement, personal attention, and the confidence to ask questions."
        >
          More Than Tutors. Mentors, Friends, and Role Models.
        </SectionHeading>

        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <Reveal
              key={feature.title}
              delay={index * 80}
              className="flex flex-col gap-3 border-t border-ink-200 pt-6"
            >
              <h3 className="text-lg font-semibold tracking-[-0.01em] text-ink-900">
                {feature.title}
              </h3>
              <p className="text-[0.95rem] leading-relaxed text-ink-600">{feature.body}</p>
            </Reveal>
          ))}
        </div>

        {ABOUT_IMAGES.tutoring ? (
        <Reveal delay={240} className="mt-12">
          <ImagePlaceholder
            src={ABOUT_IMAGES.tutoring}
            alt="A tutor working with a student"
            label="Tutoring in Action"
            description="Replace with a genuine photo of a tutor working with a student."
            aspectRatio="16 / 7"
          />
        </Reveal>
        ) : null}
      </Container>
    </section>
  )
}
