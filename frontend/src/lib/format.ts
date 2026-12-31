/**
 * Locale-aware formatting for money, dates and places.
 *
 * The language comes from <html lang>, so adding Amharic later changes one
 * attribute rather than every component. Amounts are always shown with their
 * own currency and are never converted.
 */
export function currentLocale(): string {
  return (typeof document !== 'undefined' && document.documentElement.lang) || 'en'
}

/** Accepts the decimal strings the API sends, so no precision is lost before display. */
export function formatMoney(amount: string | number, currency: string | null): string {
  const value = Number(amount)
  if (!Number.isFinite(value)) return '—'
  const digits = { minimumFractionDigits: value % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 }
  if (!currency) return new Intl.NumberFormat(currentLocale(), digits).format(value)
  return new Intl.NumberFormat(currentLocale(), {
    style: 'currency',
    currency,
    // "ETB 500" rather than "Br 500": the code is unambiguous across countries.
    currencyDisplay: 'code',
    ...digits,
  }).format(value)
}

/** In the reader's own time zone. */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}

export function countryName(code: string | null | undefined): string {
  if (!code) return ''
  try {
    return new Intl.DisplayNames([currentLocale()], { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

/** ISO 3166-1 alpha-2. Keep in step with backend/src/lib/countries.js. */
const COUNTRY_CODES =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(
    ' ',
  )

let countries: { code: string; name: string }[] | null = null

/** Alphabetical, with Ethiopia first because most people here choose it. */
export function countryOptions() {
  countries ??= COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) =>
    a.code === 'ET' ? -1 : b.code === 'ET' ? 1 : a.name.localeCompare(b.name),
  )
  return countries
}

/** Offered in menus. The API accepts any ISO 4217 code. */
export const CURRENCIES = ['ETB', 'USD', 'EUR', 'GBP', 'KES', 'UGX', 'TZS', 'ZAR', 'NGN', 'AED', 'SAR', 'CAD', 'AUD', 'INR']

export const DAYS = [
  ['MON', 'Monday'],
  ['TUE', 'Tuesday'],
  ['WED', 'Wednesday'],
  ['THU', 'Thursday'],
  ['FRI', 'Friday'],
  ['SAT', 'Saturday'],
  ['SUN', 'Sunday'],
] as const

export const TIMES = [
  ['MORNING', 'Morning'],
  ['AFTERNOON', 'Afternoon'],
  ['EVENING', 'Evening'],
] as const

export const QUALIFICATIONS = [
  ['HIGH_SCHOOL', 'High school'],
  ['DIPLOMA', 'Diploma'],
  ['BACHELOR', "Bachelor's degree"],
  ['MASTER', "Master's degree"],
  ['DOCTORATE', 'Doctorate'],
] as const

export function labelOf(options: readonly (readonly [string, string])[], value: string | null | undefined) {
  return options.find(([key]) => key === value)?.[1] ?? value ?? ''
}
