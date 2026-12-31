import { rateLimit } from 'express-rate-limit'

import { env } from '../config/env.js'
import { sendError } from '../lib/http.js'

/**
 * Refuses cross-site writes.
 *
 * SameSite=Lax already keeps the session cookie off cross-site POSTs. This is
 * the second lock: browsers always send Origin on a cross-origin write, so one
 * that is neither ours nor allow-listed is rejected. Requests with no Origin
 * are not from a browser page and carry no ambient cookie to abuse.
 */
export function requireTrustedOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  const origin = req.get('origin')
  if (!origin || env.corsOrigins.includes(origin) || origin === env.siteUrl) return next()

  try {
    if (new URL(origin).host === req.get('host')) return next()
  } catch {
    // Falls through: `null` and malformed origins are not trusted.
  }
  sendError(res, 403, 'UNTRUSTED_ORIGIN', 'This request came from an unrecognised site.')
}

const limiter = (limit, minutes) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    // Never skippable in production, whatever the environment says.
    skip: () => !env.isProduction && process.env.RATE_LIMIT === 'off',
    handler: (_req, res) =>
      sendError(res, 429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please wait a few minutes and try again.'),
  })

/** Per IP address. Whole schools share one, so the general limit is generous. */
export const apiLimiter = limiter(1200, 15)
/** Password guessing. */
export const signInLimiter = limiter(20, 15)
/** Endpoints that send email or accept anonymous text. */
export const submissionLimiter = limiter(20, 60)
export const uploadLimiter = limiter(60, 60)
