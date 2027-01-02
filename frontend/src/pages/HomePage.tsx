import { BecomeATutorSection } from '@/components/home/BecomeATutorSection'
import { CTASection } from '@/components/home/CTASection'
import { FaqAndContact } from '@/components/home/FaqAndContact'
import { FeaturedTutors } from '@/components/home/FeaturedTutors'
import { GlobalLearningSection } from '@/components/home/GlobalLearningSection'
import { Hero } from '@/components/home/Hero'
import { LearnSection } from '@/components/home/LearnSection'
import { LearningJourney } from '@/components/home/LearningJourney'
import { ServicesSection } from '@/components/home/ServicesSection'
import { StatsSection } from '@/components/home/StatsSection'
import { TrustSection } from '@/components/home/TrustSection'
import { VerificationSteps } from '@/components/home/VerificationSteps'
import { PageShell } from '@/components/layout/PageShell'
import { TestimonialsSection } from '@/components/testimonials/TestimonialsSection'

/**
 * The homepage, in the order a visitor needs it: what this is and a search, what
 * is on offer, how it works, who the tutors are, why to trust them, then the
 * door for tutors and answers to common questions.
 *
 * Two sections appear only when there is something true to show:
 * - StatsSection counts real records and hides the ones that are zero.
 * - TestimonialsSection renders real testimonials, of which there are none yet.
 */
export function HomePage() {
  return (
    <PageShell bare>
      {/* The only <h1> on the page. */}
      <Hero />
      <LearnSection />
      <ServicesSection />
      <LearningJourney />
      <FeaturedTutors />
      <StatsSection />
      <VerificationSteps />
      <TrustSection />
      <TestimonialsSection />
      <GlobalLearningSection />
      <BecomeATutorSection />
      <FaqAndContact />
      <CTASection />
    </PageShell>
  )
}
