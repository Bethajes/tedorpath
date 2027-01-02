import { Link } from 'react-router-dom'

import { Container } from '@/components/layout/PageShell'
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder'
import { Reveal } from '@/components/ui/Reveal'

import { ABOUT_IMAGES } from '@/content/aboutImages'

export function AboutHero() {
  return (
    <section className="tt-hero">
      <div aria-hidden="true" className="tt-facets" />
      <div aria-hidden="true" className="tt-fade" />

      <Container className="relative flex flex-col gap-12 py-16 sm:py-20 lg:flex-row lg:items-center lg:gap-16 lg:py-24">
        <div className="lg:w-[34rem] lg:shrink-0">
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-200">
              Our Story
            </p>
          </Reveal>

          <Reveal delay={80}>
            <h1 className="mt-4 text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-4xl lg:text-[2.6rem]">
              Two University Students. One Vision for Ethiopian Education.
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="mt-6 text-lg leading-relaxed text-ink-200">
              Founded in 2014 E.C., Tedor Tutors began with a simple belief: every student
              deserves the guidance, confidence, and opportunity to achieve their full
              potential.
            </p>
          </Reveal>

          <Reveal delay={240}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link to="/request-tutor" className="tt-cta tt-cta--primary whitespace-nowrap">
                Find a Tutor
              </Link>
              <a href="#our-journey" className="tt-cta tt-cta--outline whitespace-nowrap">
                Explore Our Journey
              </a>
            </div>
          </Reveal>
        </div>

        {ABOUT_IMAGES.founders ? (
        <Reveal delay={200} className="min-w-0 flex-1">
          <ImagePlaceholder
            src={ABOUT_IMAGES.founders}
            alt="Bethel Berihun and Abreham Bosha, co-founders of Tedor Tutors"
            label="Founders' Photo"
            description="Replace with an authentic photo of Bethel and Abreham."
            aspectRatio="4 / 5"
          />
        </Reveal>
        ) : null}
      </Container>
    </section>
  )
}
