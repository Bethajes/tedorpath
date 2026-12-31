import { Prisma } from '@prisma/client'
import { Router } from 'express'
import { z } from 'zod'

import { audit } from '../../lib/audit.js'
import { HttpError, conflict, handle, notFound, paginated, parse, skipTake } from '../../lib/http.js'
import { notifyAdmins, notifyUser } from '../../lib/notify.js'
import { prisma } from '../../lib/prisma.js'
import { currencyCode, moneyAmount, optionalText, pageQuery, uuid } from '../../lib/schemas.js'
import { requireAdmin } from '../../middleware/adminAuth.js'
import { requireAuth } from '../auth/middleware.js'

/**
 * The money ledger.
 *
 * Entries are never edited or deleted (the database refuses both). A mistake
 * is corrected by a reversal, so the books always show what happened and who
 * recorded it. Totals are always per currency and are never added together.
 */
export const LEDGER_TYPES = ['CLIENT_PAYMENT', 'TUTOR_COMMISSION', 'TUTOR_EARNING', 'TUTOR_PAYOUT', 'REFUND', 'EXPENSE']
const CASH_IN = ['CLIENT_PAYMENT', 'TUTOR_COMMISSION']
const CASH_OUT = ['TUTOR_PAYOUT', 'REFUND', 'EXPENSE']
const NEEDS_TUTOR = ['TUTOR_COMMISSION', 'TUTOR_EARNING', 'TUTOR_PAYOUT']

const ENTRY_SELECT = {
  id: true,
  type: true,
  amount: true,
  currency: true,
  occurredAt: true,
  method: true,
  externalRef: true,
  note: true,
  requestId: true,
  reversalOfId: true,
  createdById: true,
  createdAt: true,
  reversedBy: { select: { id: true } },
  tutorProfile: { select: { id: true, displayName: true } },
}

const zero = () => new Prisma.Decimal(0)

/** What each tutor is owed, per currency: earnings minus payouts. */
async function balances(tutorProfileId, db = prisma) {
  const rows = await db.ledgerEntry.groupBy({
    by: ['currency', 'type'],
    where: { tutorProfileId, type: { in: ['TUTOR_EARNING', 'TUTOR_PAYOUT'] } },
    _sum: { amount: true },
  })
  const result = {}
  for (const { currency, type, _sum } of rows) {
    result[currency] ??= zero()
    result[currency] = type === 'TUTOR_EARNING' ? result[currency].plus(_sum.amount) : result[currency].minus(_sum.amount)
  }
  return result
}

/** Serialises everything that spends one tutor's balance. */
const lockTutor = (tx, id) => tx.$queryRaw`SELECT "id" FROM "tutor_profiles" WHERE "id" = ${id}::uuid FOR UPDATE`

async function available(tx, tutorProfileId, currency, exceptPayoutId) {
  const owed = (await balances(tutorProfileId, tx))[currency] ?? zero()
  const pending = await tx.payoutRequest.aggregate({
    where: { tutorProfileId, currency, status: 'PENDING', ...(exceptPayoutId && { id: { not: exceptPayoutId } }) },
    _sum: { amount: true },
  })
  return owed.minus(pending._sum.amount ?? 0)
}

export const adminFinanceRouter = Router()
adminFinanceRouter.use('/finance', requireAdmin)

const date = z.iso.date('Use a date like 2027-01-31.').transform((value) => new Date(`${value}T00:00:00Z`))
const period = {
  from: date.optional(),
  // Inclusive: the filter runs up to the start of the following day.
  to: date.transform((value) => new Date(value.getTime() + 86_400_000)).optional(),
}
const inPeriod = ({ from, to }) => (from || to ? { occurredAt: { gte: from, lt: to } } : {})

adminFinanceRouter.get(
  '/finance/summary',
  handle(async (req) => {
    const query = parse(z.object(period), req.query)
    const [rows, owedRows] = await Promise.all([
      prisma.ledgerEntry.groupBy({ by: ['currency', 'type'], where: inPeriod(query), _sum: { amount: true } }),
      // Always all-time: a debt does not disappear because of a date filter.
      prisma.ledgerEntry.groupBy({
        by: ['currency', 'type'],
        where: { type: { in: ['TUTOR_EARNING', 'TUTOR_PAYOUT'] } },
        _sum: { amount: true },
      }),
    ])
    const currencies = {}
    const get = (code) => (currencies[code] ??= { totals: {}, cashIn: zero(), cashOut: zero(), owedToTutors: zero() })
    for (const { currency, type, _sum } of rows) {
      const c = get(currency)
      c.totals[type] = _sum.amount
      if (CASH_IN.includes(type)) c.cashIn = c.cashIn.plus(_sum.amount)
      if (CASH_OUT.includes(type)) c.cashOut = c.cashOut.plus(_sum.amount)
    }
    for (const { currency, type, _sum } of owedRows) {
      const c = get(currency)
      c.owedToTutors = type === 'TUTOR_EARNING' ? c.owedToTutors.plus(_sum.amount) : c.owedToTutors.minus(_sum.amount)
    }
    return {
      currencies: Object.entries(currencies)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([currency, c]) => ({ currency, ...c, net: c.cashIn.minus(c.cashOut) })),
    }
  }),
)

const listFilter = {
  type: z.enum(LEDGER_TYPES).optional(),
  currency: currencyCode.optional(),
  tutorProfileId: uuid.optional(),
  requestId: uuid.optional(),
  ...period,
}
const toWhere = ({ type, currency, tutorProfileId, requestId, ...rest }) => ({
  type,
  currency,
  tutorProfileId,
  requestId,
  ...inPeriod(rest),
})

adminFinanceRouter.get(
  '/finance/entries',
  handle(async (req) => {
    const query = parse(z.object({ ...pageQuery, ...listFilter }), req.query)
    const where = toWhere(query)
    const [items, total] = await Promise.all([
      prisma.ledgerEntry.findMany({
        where,
        select: ENTRY_SELECT,
        orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
        ...skipTake(query),
      }),
      prisma.ledgerEntry.count({ where }),
    ])
    return paginated(items, query, total)
  }),
)

/** Spreadsheets run a cell that starts with one of these as a formula. */
export const csvCell = (value) => {
  let text = value == null ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

adminFinanceRouter.get(
  '/finance/report.csv',
  handle(async (req, res) => {
    const where = toWhere(parse(z.object(listFilter), req.query))
    const rows = await prisma.ledgerEntry.findMany({
      where,
      select: ENTRY_SELECT,
      orderBy: [{ occurredAt: 'asc' }, { createdAt: 'asc' }],
      take: 50_000,
    })
    await audit(req, 'FINANCE_EXPORTED', 'LedgerEntry', null, { rows: rows.length })
    const lines = [
      ['Date', 'Type', 'Amount', 'Currency', 'Tutor', 'Method', 'Reference', 'Note', 'Entry id', 'Reverses'],
      ...rows.map((r) => [
        r.occurredAt.toISOString().slice(0, 10),
        r.type,
        r.amount.toFixed(2),
        r.currency,
        r.tutorProfile?.displayName,
        r.method,
        r.externalRef,
        r.note,
        r.id,
        r.reversalOfId,
      ]),
    ]
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="tedor-ledger.csv"',
    })
    // The byte order mark is what makes Excel read Amharic names correctly.
    res.send(`\uFEFF${lines.map((line) => line.map(csvCell).join(',')).join('\r\n')}\r\n`)
  }),
)

const entrySchema = z
  .object({
    type: z.enum(LEDGER_TYPES, { error: 'Choose what kind of entry this is.' }),
    amount: moneyAmount,
    currency: currencyCode,
    occurredAt: date.optional(),
    method: optionalText(60),
    externalRef: optionalText(120),
    note: optionalText(500),
    requestId: uuid.nullish(),
    tutorProfileId: uuid.nullish(),
  })
  .strict()
  .refine((value) => !NEEDS_TUTOR.includes(value.type) || value.tutorProfileId, {
    path: ['tutorProfileId'],
    message: 'Choose the tutor this entry belongs to.',
  })

adminFinanceRouter.post(
  '/finance/entries',
  handle(async (req) => {
    const data = parse(entrySchema, req.body)
    try {
      return await prisma.$transaction(async (tx) => {
        if (data.type === 'TUTOR_PAYOUT') {
          await lockTutor(tx, data.tutorProfileId)
          if ((await available(tx, data.tutorProfileId, data.currency)).lessThan(data.amount)) {
            throw conflict('INSUFFICIENT_BALANCE', 'This is more than the tutor is owed in that currency.')
          }
        }
        const entry = await tx.ledgerEntry.create({ data: { ...data, createdById: req.user.id }, select: ENTRY_SELECT })
        await audit(req, 'LEDGER_ENTRY_CREATED', 'LedgerEntry', entry.id, { type: data.type, amount: data.amount, currency: data.currency }, tx)
        return entry
      })
    } catch (error) {
      if (error?.code === 'P2003') throw new HttpError(422, 'VALIDATION_ERROR', 'That tutor or request does not exist.')
      throw error
    }
  }, 201),
)

adminFinanceRouter.post(
  '/finance/entries/:id/reverse',
  handle(async (req) => {
    const id = parse(uuid, req.params.id)
    const { reason } = parse(z.object({ reason: z.string().trim().min(3, 'Say why this is being reversed.').max(400) }).strict(), req.body)
    const original = await prisma.ledgerEntry.findUnique({ where: { id } })
    if (!original) throw notFound('Entry')
    if (original.reversalOfId) throw conflict('IS_REVERSAL', 'A reversal cannot itself be reversed.')
    try {
      return await prisma.$transaction(async (tx) => {
        const entry = await tx.ledgerEntry.create({
          data: {
            type: original.type,
            amount: original.amount.negated(),
            currency: original.currency,
            method: original.method,
            requestId: original.requestId,
            tutorProfileId: original.tutorProfileId,
            reversalOfId: original.id,
            note: `Reversal: ${reason}`,
            createdById: req.user.id,
          },
          select: ENTRY_SELECT,
        })
        await audit(req, 'LEDGER_ENTRY_REVERSED', 'LedgerEntry', original.id, { reversalId: entry.id, reason }, tx)
        return entry
      })
    } catch (error) {
      if (error?.code === 'P2002') throw conflict('ALREADY_REVERSED', 'This entry has already been reversed.')
      throw error
    }
  }, 201),
)

const PAYOUT_SELECT = {
  id: true,
  amount: true,
  currency: true,
  status: true,
  note: true,
  decisionNote: true,
  decidedAt: true,
  createdAt: true,
}

adminFinanceRouter.get(
  '/finance/payouts',
  handle(async (req) => {
    const query = parse(z.object({ ...pageQuery, status: z.enum(['PENDING', 'PAID', 'REJECTED', 'CANCELLED']).optional() }), req.query)
    const where = { status: query.status }
    const [items, total] = await Promise.all([
      prisma.payoutRequest.findMany({
        where,
        select: { ...PAYOUT_SELECT, tutorProfile: { select: { id: true, displayName: true, contactPhone: true } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...skipTake(query),
      }),
      prisma.payoutRequest.count({ where }),
    ])
    return paginated(items, query, total)
  }),
)

/** Records that a withdrawal was paid or refused. No money moves here. */
adminFinanceRouter.patch(
  '/finance/payouts/:id',
  handle(async (req) => {
    const id = parse(uuid, req.params.id)
    const body = parse(
      z
        .object({
          status: z.enum(['PAID', 'REJECTED']),
          method: optionalText(60),
          externalRef: optionalText(120),
          decisionNote: optionalText(500),
        })
        .strict()
        .refine((value) => value.status !== 'REJECTED' || value.decisionNote, {
          path: ['decisionNote'],
          message: 'Tell the tutor why this was refused.',
        }),
      req.body,
    )
    const { payout, userId } = await prisma.$transaction(async (tx) => {
      const current = await tx.payoutRequest.findUnique({
        where: { id },
        include: { tutorProfile: { select: { userId: true } } },
      })
      if (!current) throw notFound('Withdrawal request')
      await lockTutor(tx, current.tutorProfileId)
      const { count } = await tx.payoutRequest.updateMany({
        where: { id, status: 'PENDING' },
        data: { status: body.status, decisionNote: body.decisionNote, decidedById: req.user.id, decidedAt: new Date() },
      })
      if (count !== 1) throw conflict('ALREADY_DECIDED', 'This withdrawal has already been dealt with.')

      let ledgerEntryId = null
      if (body.status === 'PAID') {
        if ((await available(tx, current.tutorProfileId, current.currency, id)).lessThan(current.amount)) {
          throw conflict('INSUFFICIENT_BALANCE', 'The tutor is no longer owed this much.')
        }
        const entry = await tx.ledgerEntry.create({
          data: {
            type: 'TUTOR_PAYOUT',
            amount: current.amount,
            currency: current.currency,
            tutorProfileId: current.tutorProfileId,
            method: body.method,
            externalRef: body.externalRef,
            createdById: req.user.id,
          },
        })
        ledgerEntryId = entry.id
      }
      const updated = await tx.payoutRequest.update({ where: { id }, data: { ledgerEntryId }, select: PAYOUT_SELECT })
      await audit(req, `PAYOUT_${body.status}`, 'PayoutRequest', id, { ledgerEntryId }, tx)
      return { payout: updated, userId: current.tutorProfile.userId }
    })
    void notifyUser(userId, {
      type: 'PAYOUT_UPDATE',
      title: body.status === 'PAID' ? 'Your withdrawal has been paid' : 'Your withdrawal was not approved',
      body: 'Open your earnings page for the details.',
      link: '/tutor/earnings',
    })
    return payout
  }),
)

// --- The tutor's own earnings -------------------------------------------------

export const earningsRouter = Router()
earningsRouter.use(requireAuth)

async function ownTutor(userId) {
  const profile = await prisma.tutorProfile.findUnique({ where: { userId }, select: { id: true } })
  if (!profile) throw notFound('Tutor profile')
  return profile.id
}

earningsRouter.get(
  '/',
  handle(async (req) => {
    const id = await ownTutor(req.user.id)
    const [owed, payouts, entries] = await Promise.all([
      balances(id),
      prisma.payoutRequest.findMany({ where: { tutorProfileId: id }, select: PAYOUT_SELECT, orderBy: { createdAt: 'desc' }, take: 50 }),
      prisma.ledgerEntry.findMany({
        where: { tutorProfileId: id, type: { in: NEEDS_TUTOR } },
        select: { id: true, type: true, amount: true, currency: true, occurredAt: true },
        orderBy: { occurredAt: 'desc' },
        take: 50,
      }),
    ])
    const free = await Promise.all(Object.keys(owed).map(async (currency) => [currency, await available(prisma, id, currency)]))
    return {
      balances: free.map(([currency, amount]) => ({ currency, owed: owed[currency], available: amount })),
      payouts,
      entries,
    }
  }),
)

earningsRouter.post(
  '/withdrawals',
  handle(async (req) => {
    const body = parse(z.object({ amount: moneyAmount, currency: currencyCode, note: optionalText(500) }).strict(), req.body)
    const id = await ownTutor(req.user.id)
    const payout = await prisma.$transaction(async (tx) => {
      await lockTutor(tx, id)
      if ((await available(tx, id, body.currency)).lessThan(body.amount)) {
        throw conflict('INSUFFICIENT_BALANCE', 'That is more than your available balance.')
      }
      return tx.payoutRequest.create({ data: { ...body, tutorProfileId: id }, select: PAYOUT_SELECT })
    })
    void notifyAdmins({
      type: 'PAYOUT_REQUESTED',
      title: 'New withdrawal request',
      body: 'A tutor has asked to withdraw their earnings.',
      link: '/admin/finance',
    })
    return payout
  }, 201),
)

earningsRouter.post(
  '/withdrawals/:id/cancel',
  handle(async (req) => {
    const { count } = await prisma.payoutRequest.updateMany({
      where: { id: parse(uuid, req.params.id), status: 'PENDING', tutorProfile: { userId: req.user.id } },
      data: { status: 'CANCELLED' },
    })
    if (count !== 1) throw notFound('Pending withdrawal')
    return { cancelled: true }
  }),
)
