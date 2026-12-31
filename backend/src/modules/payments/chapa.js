import { createHmac, timingSafeEqual } from 'node:crypto'

import { env } from '../../config/env.js'

/**
 * Chapa (chapa.co), the Ethiopian payment gateway.
 *
 * Off unless CHAPA_SECRET_KEY is set. Nothing the browser or even a signed
 * webhook says is taken as proof of payment: `verify` asks Chapa directly, and
 * only that answer is recorded.
 */
const BASE = () => process.env.CHAPA_API_URL ?? 'https://api.chapa.co/v1'

export const isChapaEnabled = () => Boolean(env.chapaSecretKey)
export const CHAPA_CURRENCIES = ['ETB', 'USD']

async function call(path, options = {}) {
  const response = await fetch(`${BASE()}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${env.chapaSecretKey}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15_000),
  })
  const body = await response.json().catch(() => null)
  return { ok: response.ok && body?.status === 'success', status: response.status, data: body?.data }
}

/** Opens a hosted checkout and returns its address, or null. */
export async function startCheckout({ txRef, amount, currency, email, name, returnUrl, callbackUrl }) {
  const { ok, status, data } = await call('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      amount,
      currency,
      email,
      first_name: name,
      tx_ref: txRef,
      callback_url: callbackUrl,
      return_url: returnUrl,
      customization: { title: 'Tedor Tutors', description: 'Tutoring payment' },
    }),
  })
  if (!ok || !data?.checkout_url?.startsWith('https://')) {
    console.error('[payments] chapa refused to start a checkout:', status)
    return null
  }
  return data.checkout_url
}

/** What Chapa itself says about a transaction. */
export async function verify(txRef) {
  const { ok, data } = await call(`/transaction/verify/${encodeURIComponent(txRef)}`)
  if (!data) return { state: 'UNKNOWN' }
  if (ok && data.status === 'success') {
    return { state: 'SUCCEEDED', txRef: data.tx_ref, amount: data.amount, currency: data.currency, reference: data.reference }
  }
  return { state: data.status === 'failed' ? 'FAILED' : 'UNKNOWN' }
}

/**
 * Checks `x-chapa-signature`, an HMAC of the payload.
 *
 * Chapa also sends `chapa-signature`, which is computed from the key alone. It
 * is the same on every request, so it proves nothing and is ignored.
 */
export function isSignedByChapa(rawBody, signature) {
  if (!rawBody || typeof signature !== 'string') return false
  const expected = createHmac('sha256', env.chapaWebhookSecret).update(rawBody).digest()
  const given = Buffer.from(signature, 'hex')
  return given.length === expected.length && timingSafeEqual(given, expected)
}
