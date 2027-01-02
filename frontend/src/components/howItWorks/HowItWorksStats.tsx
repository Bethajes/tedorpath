import { useEffect, useState } from 'react'

import { Container } from '@/components/layout/PageShell'
import { SectionHeading } from '@/components/sections/SectionHeading'
import { Reveal } from '@/components/ui/Reveal'
import { getPublicStats } from '@/features/tutors/tutors.api'
import type { PublicStats } from '@/features/tutors/tutors.types'
import { publishedStats } from '@/lib/publicStats'

import { STAT_DEFINITIONS } from './howItWorksContent'

/**
 * The trust band: what the platform actually looks like right now.
 *
 * The same rule as the homepage band: a figure that is zero or unknown is left
 * out, and with no approved tutor there is no band at all.
 */
export function HowItWorksStats() {
  // `undefined` means "not known yet", which is deliberately distinct from 0
  // ("known to be none") so the two can render the same honest wording without
  // conflating a pending request with an empty database.
  const [stats, setStats] = useState<PublicStats | undefined>(undefined)

  useEffect(() => {
    // Ignore the result if the component unmounts first: this page is a lazy
    // route chunk, so navigating away mid-request is entirely ordinary.
    let active = true

    getPublicStats()
      .then((result) => {
        if (active) setStats(result)
      })
      .catch(() => {
        // Silent by design — no error message, no retry, no banner. Each card
        // falls back to its own wording.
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
      aria-labelledby="hiw-stats-heading"
      className="tt-hero relative isolate overflow-hidden border-y border-brand-900/50 py-16 sm:py-20 lg:py-24"
    >
      <div aria-hidden="true" className="tt-facets tt-facets--band" />

      <Container className="relative">
        <SectionHeading
          id="hiw-stats-heading"
          eyebrow="Where things stand"
          tone="onDark"
          lede="The tutors, subjects and places you can choose from right now."
        >
          The platform today
        </SectionHeading>

        <dl className="mt-12 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {known.map(({ value, ...definition }, index) => {
            return (
              <Reveal
                key={definition.key}
                delay={index * 80}
                className="tt-stat flex flex-col rounded-2xl border border-ink-800 bg-ink-900/50 p-5 sm:p-6"
              >
                {/*
                  `dt` first, then the figures, and the visual order set with
                  `order`: the biggest number wants to be the first thing read,
                  but a description list is only well-formed with its term
                  ahead of its descriptions.
                */}
                <dt className="order-2 mt-2 text-sm font-semibold text-brand-200">
                  {definition.label}
                </dt>
                <dd
                  data-testid={`tt-stat-${definition.key}`}
                  className="order-1 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl"
                >
                  {value}
                </dd>
                <dd className="order-3 mt-1 text-xs leading-relaxed text-ink-400">
                  {definition.sub}
                </dd>
              </Reveal>
            )
          })}
        </dl>
      </Container>
    </section>
  )
}
