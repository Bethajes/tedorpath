import { Container } from '@/components/layout/PageShell'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/sections/SectionHeading'

export function AboutVision() {
  return (
    <section className="tt-hero section-y">
      <div aria-hidden="true" className="tt-facets" />
      <Container className="relative">
        <SectionHeading
          id="vision-heading"
          eyebrow="Our Vision for Ethiopia"
          lede="We envision an Ethiopia where every student has the opportunity to receive quality education, discover their potential, and contribute meaningfully to society."
          tone="onDark"
        >
          Building Ethiopia&apos;s Future, One Student at a Time.
        </SectionHeading>

        <Reveal delay={120} className="mt-8 max-w-2xl">
          <p className="text-lg leading-relaxed text-ink-200">
            We are committed to improving how students learn, supporting tutors in their work,
            and helping families find reliable educational guidance. Every student we support
            is an investment in a stronger, more educated generation.
          </p>
        </Reveal>

        <Reveal delay={200} className="mt-10">
          <p className="text-xl font-semibold tracking-[-0.01em] text-white">
            Empowering Students. Inspiring Excellence. Building Ethiopia&apos;s Future.
          </p>
        </Reveal>

      </Container>
    </section>
  )
}
