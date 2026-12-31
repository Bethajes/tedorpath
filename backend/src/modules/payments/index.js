import { randomUUID } from 'node:crypto'

import { Prisma } from '@prisma/client'
import { Router } from 'express'
import { z } from 'zod'

import { env } from '../../config/env.js'
import { audit } from '../../lib/audit.js'
import { HttpError, conflict, handle, notFound, parse, sendError } from '../../lib/http.js'
import { notifyAdmins, notifyUser } from '../../lib/notify.js'
import { prisma } from '../../lib/prisma.js'
import { currencyCode, moneyAmount, uuid } from '../../lib/schemas.js'
import { requireAdmin } from '../../middleware/adminAuth.js'
import { requireAuth } from '../auth/middleware.js'

import { CHAPA_CURRENCIES, isChapaEnabled, isSignedByChapa, startCheckout, verify } from './chapa.js'

export const paymentsRouter = Router()

/**
 * Settles a payment from the provider's own answer.
 *
 * Safe to call any number of times: the PENDING condition lets one caller
 * record the ledger entry, and a repeated webhook finds nothing left to do.
 */
export async function settle(txRef) {
  const intent = await prisma.paymentIntent.findUnique({
    where: { txRef },
    include: { request: { select: { id: true, userId: true, subject: true } } },
  })
  if (!intent) throw notFound('Payment')
  if (intent.status !== 'PENDING') return intent.status

  const answer = await verify(txRef)
  if (answer.state === 'FAILED') {
    await prisma.paymentIntent.updateMany({ where: { txRef, status: 'PENDING' }, data: { status: 'FAILED' } })
    return 'FAILED'
  }
  if (answer.state !== 'SUCCEEDED') return 'PENDING'

  const matches =
    answer.txRef === txRef &&
    answer.currency === intent.currency &&
    /^\d+(\.\d+)?$/.test(String(answer.amount)) &&
    new Prisma.Decimal(String(answer.amount)).equals(intent.amount)
  if (!matches) {
    console.error('[payments] amount or currency mismatch for', txRef)
    void notifyAdmins({
      type: 'PAYMENT_MISMATCH',
      title: 'A payment needs checking',
      body: 'The provider reported a different amount or currency from the one requested. It was not recorded.',
      link: `/admin/requests/${intent.requestId}`,
    })
    return 'PENDING'
  }

  const recorded = await prisma.$transaction(async (tx) => {
    const { count } = await tx.paymentIntent.updateMany({
      where: { txRef, status: 'PENDING' },
      data: { status: 'SUCCEEDED', verifiedAt: new Date() },
    })
    if (count !== 1) return false
    const entry = await tx.ledgerEntry.create({
      data: {
        type: 'CLIENT_PAYMENT',
        amount: intent.amount,
        currency: intent.currency,
        method: 'CHAPA',
        externalRef: answer.reference ?? txRef,
        requestId: intent.requestId,
      },
    })
    await tx.paymentIntent.update({ where: { txRef }, data: { ledgerEntryId: entry.id } })
    await audit(null, 'PAYMENT_VERIFIED', 'PaymentIntent', intent.id, { txRef, ledgerEntryId: entry.id }, tx)
    return true
  })
  if (recorded) {
    void notifyUser(intent.request.userId, {
      type: 'PAYMENT_RECEIVED',
      title: 'Payment received',
      body: `Your payment for ${intent.request.subject} tutoring has been confirmed.`,
      link: `/dashboard/requests/${intent.requestId}`,
    })
  }
  return 'SUCCEEDED'
}

/** Mounted before express.json(), because the signature covers the raw bytes. */
export async function chapaWebhook(req, res) {
  if (!isChapaEnabled()) return sendError(res, 404, 'NOT_FOUND', 'Endpoint not found.')
  if (!isSignedByChapa(req.body, req.get('x-chapa-signature'))) {
    return sendError(res, 401, 'INVALID_SIGNATURE', 'Signature check failed.')
  }
  let txRef
  try {
    txRef = JSON.parse(req.body.toString('utf8')).tx_ref
  } catch {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Request body must be valid JSON.')
  }
  // Payout events carry no tx_ref, and other references are not ours.
  if (typeof txRef === 'string' && txRef.startsWith('tedor-')) {
    try {
      await settle(txRef)
    } catch (error) {
      // Not found is final. Anything else answers 500 so Chapa tries again.
      if (!(error instanceof HttpError)) throw error
    }
  }
  res.status(200).json({ success: true, data: null })
}

const clientPayment = async (req) => {
  const intent = await prisma.paymentIntent.findFirst({
    where: { id: parse(uuid, req.params.id), request: { userId: req.user.id, deletedAt: null } },
  })
  if (!intent) throw notFound('Payment')
  return intent
}

paymentsRouter.post(
  '/payments/:id/checkout',
  requireAuth,
  handle(async (req) => {
    if (!isChapaEnabled()) {
      throw new HttpError(503, 'PAYMENTS_UNAVAILABLE', 'Online payment is not available yet. Please contact us.')
    }
    const intent = await clientPayment(req)
    if ((await settle(intent.txRef)) !== 'PENDING') {
      throw conflict('PAYMENT_CLOSED', 'This payment has already been dealt with. Refresh the page.')
    }
    if (intent.checkoutUrl) return { checkoutUrl: intent.checkoutUrl }
    const checkoutUrl = await startCheckout({
      txRef: intent.txRef,
      amount: intent.amount.toFixed(2),
      currency: intent.currency,
      email: req.user.email,
      name: req.user.name,
      returnUrl: `${env.siteUrl}/dashboard/requests/${intent.requestId}?payment=${intent.id}`,
      callbackUrl: `${env.siteUrl}/api/payments/chapa/callback`,
    })
    if (!checkoutUrl) throw new HttpError(502, 'PROVIDER_ERROR', 'The payment page could not be opened. Please try again.')
    await prisma.paymentIntent.update({ where: { id: intent.id }, data: { checkoutUrl } })
    return { checkoutUrl }
  }),
)

/** Chapa's own ping after a checkout. Like the webhook, it only triggers a check. */
paymentsRouter.get('/payments/chapa/callback', async (req, res) => {
  const txRef = req.query.trx_ref ?? req.query.tx_ref
  if (isChapaEnabled() && typeof txRef === 'string' && txRef.startsWith('tedor-')) {
    await settle(txRef).catch((error) => {
      if (!(error instanceof HttpError)) throw error
    })
  }
  res.status(200).json({ success: true, data: null })
})

/** Called when the client returns. It only triggers a check with Chapa. */
paymentsRouter.post(
  '/payments/:id/refresh',
  requireAuth,
  handle(async (req) => {
    const intent = await clientPayment(req)
    return { status: isChapaEnabled() ? await settle(intent.txRef) : intent.status }
  }),
)

paymentsRouter.post(
  '/admin/tutor-requests/:id/payments',
  requireAdmin,
  handle(async (req) => {
    if (!isChapaEnabled()) {
      throw new HttpError(503, 'PAYMENTS_UNAVAILABLE', 'Online payment is not configured. Record the payment by hand instead.')
    }
    const id = parse(uuid, req.params.id)
    const body = parse(
      z
        .object({
          amount: moneyAmount,
          currency: currencyCode.refine((c) => CHAPA_CURRENCIES.includes(c), 'Online payments accept ETB or USD.'),
        })
        .strict(),
      req.body,
    )
    const request = await prisma.tutorRequest.findFirst({
      where: { id, deletedAt: null },
      select: { userId: true, subject: true },
    })
    if (!request) throw notFound('Tutor request')
    if (!request.userId) {
      throw new HttpError(422, 'NO_ACCOUNT', 'This client has no account, so they cannot pay online.')
    }
    const intent = await prisma.$transaction(async (tx) => {
      const row = await tx.paymentIntent.create({
        data: { ...body, requestId: id, provider: 'CHAPA', txRef: `tedor-${randomUUID()}`, createdById: req.user.id },
        select: { id: true, amount: true, currency: true, status: true, createdAt: true },
      })
      await audit(req, 'PAYMENT_REQUESTED', 'PaymentIntent', row.id, body, tx)
      return row
    })
    void notifyUser(request.userId, {
      type: 'PAYMENT_REQUESTED',
      title: `Payment for your ${request.subject} tutoring`,
      body: 'A payment is ready for you to complete.',
      link: `/dashboard/requests/${id}`,
    })
    return intent
  }, 201),
)
