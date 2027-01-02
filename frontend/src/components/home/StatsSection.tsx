import { useEffect, useState } from 'react'

import { Container } from '@/components/layout/PageShell'
import { SectionHeading } from '@/components/sections/SectionHeading'
import { Reveal } from '@/components/ui/Reveal'
import { getPublicStats } from '@/features/tutors/tutors.api'
import type { PublicStats } from '@/features/tutors/tutors.types'
import { publishedStats } from '@/lib/publicStats'

import '../brand/surfaces.css'

/**
 * Homepage trust statistics.
 *
 * Every number comes from `GET /api/public/stats`. A count that is zero, missing or
 * malformed is left out, and with no approved tutor the whole band is: words such
 * as "Several" in its place would claim something that is not true.
 *
 * The fetch deliberately does not go through `useAsyncData` and does not gate
 * the page render. Stats are an enhancement, not the reason the homepage
 * exists, so a slow or failing endpoint must not delay or break anything else
 * on the page.
 *
 * Requirements: 4.1, 4.2, 4.3, 4.5, 4.6
 */

/** One stat card's worth of configuration, kept beside the label it describes. */
interface StatDefinition {
  key: keyof PublicStats
  label: string
}

const STAT_DEFINITIONS: StatDefinition[] = [
  { key: 'approvedTutors', label: 'Approved tutors' },
  { key: 'subjects', label: 'Subjects taught' },
  { key: 'universities', label: 'University backgrounds' },
  { key: 'countries', label: 'Countries represented' },
]

export function StatsSection() {
  // `undefined` means "not known yet", which is deliberately distinct from 0
  // ("known to be none") so the two render the same honest wording without
  // conflating a pending request with an empty database.
  const [stats, setStats] = useState<PublicStats | undefined>(undefined)

  useEffect(() => {
    // Ignore the result if the component unmounts first: a homepage section can
    // easily be replaced by a route change mid-request, and calling setState on
    // an unmounted component is both a leak and a React warning.
    let active = true

    getPublicStats()
      .then((result) => {
        if (active) setStats(result)
      })
      .catch(() => {
        // Silent by design. There is no error message here because there is
        // nothing the visitor can do about it, and an error banner next to the
        // tutor directory would suggest the directory is broken.
        if (active) setStats(undefined)
      })

    return () => {
      active = false
    }
  }, [])

  const known = publishedStats(stats, STAT_DEFINITIONS)
  if (known.length === 0) return null

  return (
    <section
      aria-labelledby="stats-heading"
      className="tt-hero relative isolate overflow-hidden py-16 sm:py-20 lg:py-24"
    >
      <div aria-hidden="true" className="tt-facets tt-facets--band" />

      <Container className="relative">
        <SectionHeading
          id="stats-heading"
          eyebrow="Where things stand"
          tone="onDark"
          lede="The tutors, subjects and places you can choose from right now."
        >
          The platform today
        </SectionHeading>

        <dl className="mt-12 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {known.map(({ key, label, value }, index) => {
            return (
              <Reveal
                key={key}
                delay={index * 80}
                className="tt-stat flex h-full flex-col rounded-2xl border border-ink-800 bg-ink-900/50 p-5 sm:p-6"
              >
                <dt className="order-2 mt-2 text-sm font-semibold leading-relaxed text-brand-200">
                  {label}
                </dt>
                <dd
                  data-testid={`stat-value-${key}`}
                  className="order-1 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl"
                >
                  {value}
                </dd>
              </Reveal>
            )
          })}
        </dl>

        {/*
          No ratings, testimonials, success rates or satisfaction scores appear
          anywhere in this section, and none should be added: the platform does
          not collect any of them, so any such figure would be invented.
          Requirement 4.6.
        */}
      </Container>
    </section>
  )
}
