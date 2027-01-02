import { Link } from 'react-router-dom'

import { Container } from '@/components/layout/PageShell'
import { Reveal } from '@/components/ui/Reveal'

export function AboutCta() {
  return (
    <section aria-labelledby="about-cta-heading" className="bg-white pb-16 sm:pb-20 lg:pb-24">
      <Container>
        <Reveal className="tt-panel rounded-3xl px-6 py-14 sm:px-12 sm:py-16 lg:px-16">
          <div className="relative max-w-2xl">
            <h2
              id="about-cta-heading"
              className="text-3xl font-bold tracking-[-0.025em] text-white sm:text-4xl"
            >
              Your Next Chapter Starts Here.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-brand-100">
              Whether you are a parent looking for the right tutor or a student ready to
              improve, Tedor Tutors is here to help you take the next step.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/request-tutor" className="tt-cta tt-cta--primary whitespace-nowrap">
                Find a Tutor
              </Link>
              <Link to="/become-a-tutor" className="tt-cta tt-cta--outline whitespace-nowrap">
                Become a Tutor
              </Link>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
