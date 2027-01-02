import { Container } from '@/components/layout/PageShell'
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/sections/SectionHeading'

import { ABOUT_IMAGES } from '@/content/aboutImages'

const FOUNDERS = [
  {
    name: 'Bethel Berihun',
    role: 'Co-founder, Tedor Tutors',
    src: ABOUT_IMAGES.bethel,
    alt: 'Portrait of Bethel Berihun',
  },
  {
    name: 'Abreham Bosha',
    role: 'Co-founder, Tedor Tutors',
    src: ABOUT_IMAGES.abreham,
    alt: 'Portrait of Abreham Bosha',
  },
]

export function AboutFounders() {
  return (
    <section className="section-y bg-ink-50">
      <Container>
        <SectionHeading id="founders-heading" eyebrow="Meet the Founders">
          The People Behind the Vision
        </SectionHeading>

        <div className="mt-10 grid gap-8 sm:grid-cols-2">
          {FOUNDERS.map((founder, index) => (
            <Reveal
              key={founder.name}
              delay={index * 100}
              className="flex flex-col gap-5"
            >
              <ImagePlaceholder
                src={founder.src}
                alt={founder.alt}
                label="Founder Portrait"
                description="Replace with a verified portrait when available."
                aspectRatio="4 / 5"
              />
              <div className="flex flex-col gap-2">
                <h3 className="text-xl font-semibold tracking-[-0.01em] text-ink-900">
                  {founder.name}
                </h3>
                <p className="text-sm font-medium text-brand-700">{founder.role}</p>
                <p className="text-[0.95rem] leading-relaxed text-ink-600">
                  Biography to be added once verified information is available.
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}
