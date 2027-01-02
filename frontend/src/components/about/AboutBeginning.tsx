import { Container } from '@/components/layout/PageShell'
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/sections/SectionHeading'

import { ABOUT_IMAGES } from '@/content/aboutImages'

export function AboutBeginning() {
  return (
    <section className="section-y bg-white">
      <Container>
        <SectionHeading id="beginning-heading" eyebrow="Our Beginning">
          Inspired by History. Driven by Education.
        </SectionHeading>

        <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal className="min-w-0">
            <ImagePlaceholder
              src={ABOUT_IMAGES.tewodros}
              alt="Historical image representing Emperor Tewodros II"
              label="Historical Inspiration"
              description="Replace with a suitable, authentic historical image."
              aspectRatio="4 / 5"
            />
          </Reveal>

          <Reveal delay={120} className="flex flex-col gap-5 text-lg leading-relaxed text-ink-600">
            <p>
              Tedor takes its name and inspiration from Emperor Tewodros II, a historic
              Ethiopian leader associated with national modernization and the pursuit of
              progress. His legacy inspires our belief that education, innovation, and
              ambition are essential to building a stronger nation.
            </p>
            <p>
              In 2014 E.C., two university students, Bethel Berihun and Abreham Bosha,
              founded Tedor Tutors around a shared mission: improve educational outcomes
              and help Ethiopian students access the support they need to succeed.
            </p>
            <p>
              What began as a vision has developed into a tutoring initiative built around
              academic excellence, personal mentorship, and trust.
            </p>
          </Reveal>
        </div>
      </Container>
    </section>
  )
}
