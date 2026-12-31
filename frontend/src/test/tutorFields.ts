import fc from 'fast-check'

/** The discovery fields every tutor DTO carries, at their "not given" values. */
export const TUTOR_FIELDS = {
  slug: 'alice-tutor',
  currency: null,
  country: null,
  countrySlug: null,
  city: null,
  citySlug: null,
  experienceYears: null,
  qualificationLevel: null,
  gender: null,
  availableDays: [],
  availableTimes: [],
  verified: false,
  institution: null,
  fieldOfStudy: null,
}

type Arbitraries = { [K in keyof typeof TUTOR_FIELDS]: fc.Arbitrary<(typeof TUTOR_FIELDS)[K]> }

export const TUTOR_FIELD_ARBITRARIES = Object.fromEntries(
  Object.entries(TUTOR_FIELDS).map(([key, value]) => [key, fc.constant(value)]),
) as Arbitraries
