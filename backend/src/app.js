import path from 'node:path'
import { pipeline } from 'node:stream'

import compression from 'compression'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'

import { env } from './config/env.js'
import { HttpError, sendError } from './lib/http.js'
import { isStorageKey, openFile } from './lib/storage.js'
import { requestLog } from './middleware/requestLog.js'
import { apiLimiter, requireTrustedOrigin } from './middleware/security.js'
import { accountRouter } from './modules/account/index.js'
import { adminAnalyticsRouter } from './modules/adminAnalytics/index.js'
import { adminRequestsRouter } from './modules/adminRequests/index.js'
import { adminTutorsRouter } from './modules/adminTutors/index.js'
import { adminUsersRouter } from './modules/adminUsers/index.js'
import { assignmentsRouter } from './modules/assignments/index.js'
import { authRouter } from './modules/auth/index.js'
import { adminContentRouter, contentRouter } from './modules/content/index.js'
import { adminDocumentsRouter, documentsRouter } from './modules/documents/index.js'
import { adminFinanceRouter, earningsRouter } from './modules/finance/index.js'
import { learningRouter } from './modules/learning/index.js'
import { onboardingRouter } from './modules/onboarding/index.js'
import { chapaWebhook, paymentsRouter } from './modules/payments/index.js'
import { frontendRouter, seoRouter } from './modules/seo/index.js'
import { adminSiteStatsRouter } from './modules/siteStats/index.js'
import { subjectsRouter } from './modules/subjects/index.js'
import { tutorProfileRouter } from './modules/tutorProfile/index.js'
import { tutorRequestsRouter } from './modules/tutorRequests/index.js'
import { publicRouter, tutorsRouter } from './modules/tutors/index.js'
import { uploadsRouter } from './modules/uploads/index.js'
import { healthRouter } from './routes/health.js'

/** Photos are written once under a random name, so they can be cached. */
function photosFromBucket(setHeaders) {
  return async (req, res, next) => {
    const key = req.path.slice(1)
    if (req.method !== 'GET' || !isStorageKey(key)) return next()
    let file
    try {
      file = await openFile('public', key)
    } catch {
      return next()
    }
    setHeaders(res)
    res.type(path.extname(key))
    res.set('Cache-Control', 'public, max-age=2592000')
    pipeline(file, res, () => {})
  }
}

/**
 * Express app.
 *
 * With FRONTEND_DIST set it also serves the website, so one process on one
 * origin runs everything and the session cookie is always first-party.
 */
export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  // Without this every visitor behind a proxy shares one rate limit; with it
  // set too high a visitor can choose their own address. See .env.example.
  app.set('trust proxy', env.trustProxy)
  if (env.isProduction) app.use(requestLog)

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          // Tutors may link a photo hosted elsewhere.
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          connectSrc: ["'self'"],
          // Lesson videos, and the learner's own voice recordings.
          frameSrc: ['https://www.youtube-nocookie.com'],
          mediaSrc: ["'self'", 'blob:'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          ...(env.isProduction && { upgradeInsecureRequests: [] }),
        },
      },
      strictTransportSecurity: env.isProduction ? { maxAge: 31_536_000, includeSubDomains: false } : false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      crossOriginResourcePolicy: { policy: 'same-site' },
    }),
  )
  app.use(compression())

  const allowedOrigins = env.corsOrigins
  app.use(
    '/api',
    cors({
      origin(origin, callback) {
        // Same-origin and non-browser callers send no origin.
        callback(null, !origin || allowedOrigins.includes(origin))
      },
      // Safe only because the origin above is an explicit allow-list.
      credentials: true,
    }),
  )

  // Before the JSON parser: the signature covers the exact bytes received.
  app.post('/api/payments/chapa/webhook', express.raw({ type: () => true, limit: '100kb' }), chapaWebhook)

  app.use('/api/health', healthRouter)
  app.use('/api', apiLimiter, requireTrustedOrigin, (_req, res, next) => {
    res.set('X-Robots-Tag', 'noindex')
    next()
  })
  app.use(express.json({ limit: '100kb' }))

  // Uploaded photos. `nosniff` (set by helmet) stops a browser from treating a
  // file as anything but the image its extension says.
  const photoHeaders = (res) => {
    res.set('Content-Disposition', 'inline')
    res.set('Cross-Origin-Resource-Policy', 'cross-origin')
    res.removeHeader('X-Robots-Tag')
  }
  app.use(
    '/api/uploads',
    env.s3Bucket
      ? photosFromBucket(photoHeaders)
      : express.static(path.resolve(env.uploadDir), {
          index: false,
          dotfiles: 'deny',
          maxAge: '30d',
          setHeaders: photoHeaders,
        }),
  )

  app.use('/api/auth', authRouter)
  app.use('/api/account', accountRouter)
  app.use('/api/assignments', assignmentsRouter)
  app.use('/api/earnings', earningsRouter)
  app.use('/api/content', contentRouter)
  app.use('/api/learning', learningRouter)
  // Reference data the public request wizard loads on entry: countries,
  // currencies, timezones, curricula and subjects.
  app.use('/api/onboarding', onboardingRouter)
  app.use('/api/tutor-requests', tutorRequestsRouter)
  app.use('/api/tutors', tutorsRouter)
  app.use('/api/public', publicRouter)
  app.use('/api/subjects', subjectsRouter)
  app.use('/api/tutor-profile', uploadsRouter, documentsRouter, tutorProfileRouter)
  app.use('/api', paymentsRouter)
  app.use(
    '/api/admin',
    adminRequestsRouter,
    adminTutorsRouter,
    adminUsersRouter,
    adminDocumentsRouter,
    adminFinanceRouter,
    adminContentRouter,
    adminSiteStatsRouter,
    adminAnalyticsRouter,
  )
  app.use(seoRouter)

  app.use('/api', (_req, res) => sendError(res, 404, 'NOT_FOUND', 'Endpoint not found.'))

  if (env.frontendDist) app.use(frontendRouter(env.frontendDist))

  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error)
    if (error instanceof HttpError) {
      return sendError(res, error.status, error.code, error.message, error.fields)
    }
    if (error?.type === 'entity.parse.failed' || error instanceof SyntaxError) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Request body must be valid JSON.')
    }
    if (error?.type === 'entity.too.large') {
      return sendError(res, 413, 'TOO_LARGE', 'That request is too large.')
    }
    if (error?.status === 404) return sendError(res, 404, 'NOT_FOUND', 'Not found.')
    // The cause is for operators. Clients never see database or stack details.
    console.error('[api] unhandled error:', error)
    sendError(res, 500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.')
  })

  return app
}
