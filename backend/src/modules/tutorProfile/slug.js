import { resolveCountry, toPlaceSlug } from '../../lib/countries.js'

/**
 * Gives a tutor their public address, once.
 *
 * Runs inside the caller's transaction. A slug never changes afterwards, even
 * if the name does, because people have shared the link and search engines have
 * indexed it. Country names are reserved: /tutors/kenya is the page for Kenya.
 */
export async function assignSlug(tx, profile) {
  if (profile.slug) return profile.slug

  const base = toPlaceSlug(profile.displayName).slice(0, 120)
  const suffix = profile.id.slice(0, 8)
  const taken =
    !base || resolveCountry(base) || (await tx.tutorProfile.findUnique({ where: { slug: base }, select: { id: true } }))
  const slug = taken ? `${base || 'tutor'}-${suffix}` : base

  await tx.tutorProfile.update({ where: { id: profile.id }, data: { slug } })
  return slug
}
