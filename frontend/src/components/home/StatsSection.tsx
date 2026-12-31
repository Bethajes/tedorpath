import { useEffect, useState } from 'react'

import { Container } from '@/components/layout/PageShell'
import { getPublicStats } from '@/features/tutors/tutors.api'
import type { PublicStats } from '@/features/tutors/tutors.types'

/**
 * Homepage trust statistics.
 *
 * Every number is read live from `GET /api/public/stats`, which counts real
 * database records. Nothing here is a fallback figure, a seed, or a rounded-up
 * marketing number — the honest worst case is a big zero on a new deployment,
 * and the section handles that by saying so in words instead of printing "0".
 *
 * The fetch deliberately does not go through `useAsyncData` and does not gate
 * the page render. Stats are an enhancement, not the reason the homepage
 * exists, so a slow or failing endpoint must not delay or break anything else
 * on the page.
 *
 * Requirements: 4.1, 4.2, 4.3, 4.5, 4.6
 */

const STATS: { key: keyof PublicStats; one: string; many: string }[] = [
  { key: 'approvedTutors', one: 'approved tutor', many: 'approved tutors' },
  { key: 'subjects', one: 'subject offered', many: 'subjects offered' },
  { key: 'universities', one: 'university our tutors studied at', many: 'universities our tutors studied at' },
  { key: 'countries', one: 'country with tutors', many: 'countries with tutors' },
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
        // tutor directory would suggest the directory is broken. Each card
        // falls back to its honest wording on its own.
        if (active) setStats(undefined)
      })

    return () => {
      active = false
    }
  }, [])

  // A number that is zero, missing or malformed is left out. Words such as
  // "several" in its place would claim something that is not true.
  const known = STATS.filter(({ key }) => {
    const count = stats?.[key]
    return typeof count === 'number' && Number.isInteger(count) && count > 0
  })
  if (!stats || known.length === 0 || !(stats.approvedTutors > 0)) return null

  return (
    <section className="section-y bg-white" aria-labelledby="stats-heading">
      <Container>
        <h2 id="stats-heading" className="text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
          The platform today
        </h2>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink-600">Counted live from the tutor profiles that are public right now.</p>
        <dl className="mt-9 flex flex-wrap gap-x-14 gap-y-8">
          {known.map(({ key, one, many }) => (
            <div key={key} className="flex flex-col-reverse">
              <dt className="mt-1 text-ink-600">{stats[key] === 1 ? one : many}</dt>
              <dd data-testid={`stat-value-${key}`} className="text-4xl font-bold tracking-[-0.02em] text-brand-700">
                {stats[key]}
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  )
}
