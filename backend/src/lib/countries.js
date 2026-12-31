/**
 * Countries, as ISO 3166-1 alpha-2 codes.
 *
 * Only the codes are listed; names come from the platform's own Unicode data,
 * so any country works in any locale without a table to maintain.
 */
const CODES =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(
    ' ',
  )

const names = new Intl.DisplayNames(['en'], { type: 'region' })

/**
 * URL segment for any script. Accents are dropped (São Paulo -> sao-paulo) and
 * non-Latin letters are kept, so አዲስ አበባ still produces a usable address.
 */
export function toPlaceSlug(value) {
  return value
    .normalize('NFKD')
    .replace(/(?<=\p{Script=Latin})\p{M}+/gu, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
}

const bySlug = new Map(CODES.map((code) => [toPlaceSlug(names.of(code)), code]))

export const isCountryCode = (code) => CODES.includes(code)
export const countryName = (code) => (isCountryCode(code) ? names.of(code) : null)
export const countrySlug = (code) => (isCountryCode(code) ? toPlaceSlug(names.of(code)) : null)

/** Accepts either `ET` or `ethiopia`. */
export function resolveCountry(value) {
  if (!value) return null
  const upper = value.toUpperCase()
  if (isCountryCode(upper)) return upper
  return bySlug.get(value.toLowerCase()) ?? null
}
