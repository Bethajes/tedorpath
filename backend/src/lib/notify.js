import { env } from '../config/env.js'

import { sendMail } from './mailer.js'
import { prisma } from './prisma.js'

/**
 * Notifications.
 *
 * The in-app row is the record; email and Telegram are copies. A failed copy
 * must never undo the action that caused it, so nothing here throws. Text
 * stays free of phone numbers, addresses and document contents because email
 * and Telegram are outside our control.
 */
export async function notifyUser(userId, { type, title, body, link }) {
  if (!userId) return
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, emailNotifications: true, status: true },
    })
    if (!user || user.status !== 'ACTIVE') return

    await prisma.notification.create({ data: { userId, type, title, body, link } })
    if (user.emailNotifications) {
      void sendMail({ to: user.email, subject: title, text: body, link: link ? env.siteUrl + link : undefined })
    }
  } catch (error) {
    console.error('[notify] could not notify user:', error?.code ?? error)
  }
}

/** Tells every administrator, plus the team's Telegram chat when configured. */
export async function notifyAdmins(notification) {
  try {
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true },
    })
    await Promise.all(admins.map((admin) => notifyUser(admin.id, notification)))
  } catch (error) {
    console.error('[notify] could not notify admins:', error?.code ?? error)
  }
  void sendTelegram(`${notification.title}\n${notification.body}\n${env.siteUrl}${notification.link ?? ''}`)
}

async function sendTelegram(text) {
  if (!env.telegramBotToken || !env.telegramAdminChatId) return
  try {
    const response = await fetch(`https://api.telegram.org/bot${env.telegramBotToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.telegramAdminChatId, text }),
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) console.error('[notify] telegram refused the message:', response.status)
  } catch (error) {
    // error.message can contain the URL, which contains the bot token.
    console.error('[notify] telegram unreachable:', error?.name)
  }
}
