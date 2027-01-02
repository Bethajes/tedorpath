import { CTASection } from '@/components/home/CTASection'
import { FaqAndContact } from '@/components/home/FaqAndContact'
import { GlobalLearningSection } from '@/components/home/GlobalLearningSection'
import { Hero } from '@/components/home/Hero'
import { LearnSection } from '@/components/home/LearnSection'
import { ServicesSection } from '@/components/home/ServicesSection'
import { StatsSection } from '@/components/home/StatsSection'
import { PageShell } from '@/components/layout/PageShell'
import { TESTIMONIALS_CONFIRMED } from '@/components/testimonials/testimonialData'
import { TestimonialsSection } from '@/components/testimonials/TestimonialsSection'

/**
 * Homepage.
 *
 * In order: what Tedor Tutors is and a search box, the free English course and
 * practice exams, what is on offer, the size of the platform, what families say,
 * learning from abroad, common questions, and one last pair of doors.
 *
 * Kept elsewhere on purpose: the steps and how a tutor is reviewed are on
 * /how-it-works, the case for trust is on /about, and tutor profiles are in the
 * directory the search box opens. Repeating them here made the page longer
 * without making any of those routes shorter.
 *
 * Two sections appear only when there is something true to show: StatsSection
 * hides figures that are zero, and testimonials wait until they are confirmed.
 */
export function HomePage() {
  return (
    <PageShell bare>
      <Hero />
      <LearnSection />
      <ServicesSection />
      <StatsSection />
      {TESTIMONIALS_CONFIRMED ? <TestimonialsSection /> : null}
      <GlobalLearningSection />
      <FaqAndContact />
      <CTASection />
    </PageShell>
  )
}
