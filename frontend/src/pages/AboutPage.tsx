import { PageShell } from '@/components/layout/PageShell'

import { AboutBeginning } from '@/components/about/AboutBeginning'
import { AboutCta } from '@/components/about/AboutCta'
import { AboutFounders } from '@/components/about/AboutFounders'
import { AboutHero } from '@/components/about/AboutHero'
import { AboutImpact } from '@/components/about/AboutImpact'
import { AboutJourney } from '@/components/about/AboutJourney'
import { AboutPhilosophy } from '@/components/about/AboutPhilosophy'
import { AboutStudentSuccess } from '@/components/about/AboutStudentSuccess'
import { AboutVision } from '@/components/about/AboutVision'

export function AboutPage() {
  return (
    <PageShell bare>
      <AboutHero />
      <AboutBeginning />
      <AboutJourney />
      <AboutImpact />
      <AboutStudentSuccess />
      <AboutPhilosophy />
      <AboutFounders />
      <AboutVision />
      <AboutCta />
    </PageShell>
  )
}
