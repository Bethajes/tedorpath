import { z } from 'zod'

import { isCountryCode } from './countries.js'

/** Zod building blocks used by more than one module. */

export const uuid = z.guid('Must be a valid id.')

/** Optional text: trimmed, capped, and null when blank. Absent stays absent. */
export const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer.`)
    .nullable()
    .transform((value) => value || null)
    .optional()

export const requiredText = (label, max, min = 1) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, min === 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be ${max} characters or fewer.`)

export const countryCode = z
  .string()
  .trim()
  .toUpperCase()
  .refine((value) => value === '' || isCountryCode(value), 'Choose a country from the list.')
  .nullable()
  .transform((value) => value || null)
  .optional()

const CURRENCIES = new Set(Intl.supportedValuesOf('currency'))

export const currencyCode = z
  .string({ error: 'Currency is required.' })
  .trim()
  .toUpperCase()
  .refine((value) => CURRENCIES.has(value), 'Use a three-letter currency code such as ETB or USD.')

/**
 * Money arrives as a decimal string and stays one all the way to the NUMERIC
 * column. It is never a JavaScript number, so 0.1 + 0.2 cannot happen to it.
 */
export const moneyAmount = z
  .union([z.string(), z.number()])
  .transform((value) => String(value).trim())
  .refine((value) => /^\d{1,12}(\.\d{1,2})?$/.test(value) && !/^0+(\.0+)?$/.test(value), {
    message: 'Enter an amount above zero with at most two decimal places.',
  })

const intParam = (fallback, max) =>
  z.preprocess(
    (value) => (value === undefined || value === '' ? fallback : value),
    z.coerce.number().int().min(1).max(max),
  )

export const pageQuery = { page: intParam(1, 100_000), limit: intParam(20, 100) }

export const searchText = z
  .string()
  .trim()
  .max(120)
  .optional()
  // LIKE wildcards are not characters anyone is searching for.
  .transform((value) => value?.replace(/[%_\\]/g, '').trim() || undefined)
