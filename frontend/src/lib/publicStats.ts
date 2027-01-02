import type { PublicStats } from '@/features/tutors/tutors.types'

/**
 * The public figures worth showing, each with its value.
 *
 * Shared by the homepage and /how-it-works because it is an honesty rule, and a
 * second copy is a second chance to get it wrong. Only a positive whole number is
 * shown, and nothing at all until at least one tutor is approved.
 *
 * Values are strings so they appear exactly as the API sent them.
 */
export function publishedStats<T extends { key: keyof PublicStats }>(
  stats: PublicStats | undefined,
  definitions: readonly T[],
): (T & { value: string })[] {
  const isCount = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value > 0
  if (!stats || !isCount(stats.approvedTutors)) return []
  return definitions
    .filter(({ key }) => isCount(stats[key]))
    .map((definition) => ({ ...definition, value: String(stats[definition.key]) }))
}
