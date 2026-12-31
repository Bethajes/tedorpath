import nodemailer from 'nodemailer'

import { env } from '../config/env.js'

/**
 * Transactional email over SMTP.
 *
 * With no SMTP_URL nothing is sent and nothing pretends to be: `sendMail`
 * returns false and the sign-in pages are told that email is unavailable.
 */
let transport

export const isMailEnabled = () => Boolean(env.smtpUrl && env.mailFrom)

const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export async function sendMail({ to, subject, text, link, linkLabel = 'Open Tedor Tutors' }) {
  if (!isMailEnabled()) return false
  transport ??= nodemailer.createTransport(env.smtpUrl)

  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#1f2733;max-width:560px">
<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>${
    link
      ? `<p><a href="${escapeHtml(link)}" style="background:#0f78c4;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">${escapeHtml(linkLabel)}</a></p><p style="font-size:14px;color:#5b6879">Or copy this address: ${escapeHtml(link)}</p>`
      : ''
  }<p style="font-size:14px;color:#5b6879">Tedor Tutors</p></div>`

  try {
    await transport.sendMail({
      from: env.mailFrom,
      to,
      subject,
      text: link ? `${text}\n\n${link}\n\nTedor Tutors` : `${text}\n\nTedor Tutors`,
      html,
    })
    return true
  } catch (error) {
    // The address is personal data, so only the failure itself is logged.
    console.error('[mail] delivery failed:', error?.code ?? error?.message)
    return false
  }
}
