import { z } from 'zod'

import { env } from '../../config/env.js'
import { HttpError, handle, parse } from '../../lib/http.js'
import { isMailEnabled, sendMail } from '../../lib/mailer.js'

import { verifyPassword } from './passwords.js'
import {
  changePassword,
  createAuthToken,
  findCredentialsUserByEmail,
  resetPassword,
  verifyEmail,
} from './service.js'
import { emailField, newPasswordField } from './validation.js'

/** Password reset, email verification and password change. */

const token = z.string().trim().min(20).max(200)

// Tokens travel in the URL fragment, which browsers never send to a server or
// in a Referer header, so they stay out of access logs.
const linkTo = (path, value) => `${env.siteUrl}${path}#token=${value}`

export async function sendVerificationEmail(user) {
  if (!isMailEnabled() || user.emailVerifiedAt) return
  try {
    const value = await createAuthToken(user.id, 'EMAIL_VERIFICATION')
    await sendMail({
      to: user.email,
      subject: 'Confirm your email address',
      text: `Hello ${user.name},\nPlease confirm this email address for your Tedor Tutors account. The link works for 3 days.`,
      link: linkTo('/verify-email', value),
      linkLabel: 'Confirm email',
    })
  } catch (error) {
    console.error('[auth] could not send verification email:', error?.code ?? error)
  }
}

async function sendResetEmail(email) {
  const record = await findCredentialsUserByEmail(email)
  if (!record || record.user.status !== 'ACTIVE') return
  const value = await createAuthToken(record.user.id, 'PASSWORD_RESET')
  await sendMail({
    to: email,
    subject: 'Reset your password',
    text: 'Someone asked to reset the password for your Tedor Tutors account. The link works for 1 hour. If this was not you, ignore this email and nothing will change.',
    link: linkTo('/reset-password', value),
    linkLabel: 'Choose a new password',
  })
}

/** Same answer, equally fast, whether or not the address has an account. */
export const forgotPasswordHandler = handle(async (req) => {
  const { email } = parse(z.object({ email: emailField }).strict(), req.body)
  if (!isMailEnabled()) {
    throw new HttpError(503, 'EMAIL_UNAVAILABLE', 'Password reset by email is not available yet. Please contact us.')
  }
  void sendResetEmail(email).catch((error) =>
    console.error('[auth] could not start a password reset:', error?.code ?? error),
  )
  return { sent: true }
})

const badLink = () =>
  new HttpError(400, 'INVALID_TOKEN', 'This link has expired or was already used. Please request a new one.')

export const resetPasswordHandler = handle(async (req) => {
  const body = parse(z.object({ token, password: newPasswordField }).strict(), req.body)
  if (!(await resetPassword(body.token, body.password))) throw badLink()
  return { reset: true }
})

export const verifyEmailHandler = handle(async (req) => {
  const body = parse(z.object({ token }).strict(), req.body)
  if (!(await verifyEmail(body.token))) throw badLink()
  return { verified: true }
})

export const resendVerificationHandler = handle(async (req) => {
  if (!isMailEnabled()) throw new HttpError(503, 'EMAIL_UNAVAILABLE', 'Email is not available yet.')
  void sendVerificationEmail(req.user)
  return { sent: true }
})

export const changePasswordHandler = handle(async (req) => {
  const body = parse(
    z.object({ currentPassword: z.string().max(128).default(''), password: newPasswordField }).strict(),
    req.body,
  )
  const record = await findCredentialsUserByEmail(req.user.email)
  // Someone who only ever used Google has no current password to give.
  if (record?.passwordHash && !(await verifyPassword(record.passwordHash, body.currentPassword))) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Your current password is not correct.', [
      { field: 'currentPassword', message: 'Your current password is not correct.' },
    ])
  }
  await changePassword(req.user.id, body.password, req.session.id)
  return { changed: true }
})
