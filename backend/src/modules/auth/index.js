import { Router } from 'express'

import {
  googleCallbackHandler,
  googleStartHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  providersHandler,
  registerHandler,
} from './controller.js'
import { requireAuth } from './middleware.js'
import {
  changePasswordHandler,
  forgotPasswordHandler,
  resendVerificationHandler,
  resetPasswordHandler,
  verifyEmailHandler,
} from './recovery.js'
import { signInLimiter, submissionLimiter } from '../../middleware/security.js'

/**
 * Authentication routes.
 *
 * `/me` is guarded; register, login and logout are the public entry points
 * that establish or clear a session. The Google pair is a redirect-based
 * conversation the API drives on the server, so no OAuth credential is ever
 * present in the browser.
 */
export const authRouter = Router()

authRouter.post('/register', submissionLimiter, registerHandler)
authRouter.post('/login', signInLimiter, loginHandler)
authRouter.post('/forgot-password', submissionLimiter, forgotPasswordHandler)
authRouter.post('/reset-password', signInLimiter, resetPasswordHandler)
authRouter.post('/verify-email', signInLimiter, verifyEmailHandler)
authRouter.post('/resend-verification', submissionLimiter, requireAuth, resendVerificationHandler)
authRouter.post('/change-password', signInLimiter, requireAuth, changePasswordHandler)
authRouter.post('/logout', logoutHandler)
authRouter.get('/me', requireAuth, meHandler)

/**
 * Which sign-in methods this server actually offers.
 *
 * A provider is only listed once it is really configured, so the frontend can
 * hide a button that would go nowhere instead of showing something that fails.
 * The response carries provider *ids* only — no client id, no secret, nothing
 * that is not already visible in the network tab.
 */
authRouter.get('/providers', providersHandler)

authRouter.get('/google', googleStartHandler)
authRouter.get('/google/callback', googleCallbackHandler)
