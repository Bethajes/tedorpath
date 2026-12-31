import { Router } from 'express'
import { z } from 'zod'

import { countryName } from '../../lib/countries.js'
import { EDUCATION_LEVELS } from '../../lib/education.js'
import { conflict, handle, notFound, paginated, parse, skipTake } from '../../lib/http.js'
import { prisma } from '../../lib/prisma.js'
import { countryCode, optionalText, pageQuery, requiredText, uuid } from '../../lib/schemas.js'
import { requireAuth } from '../auth/middleware.js'
import { PUBLIC_USER_SELECT, toPublicUser } from '../auth/service.js'
import { isChapaEnabled } from '../payments/chapa.js'
import { setRequestStatus } from '../requests/workflow.js'

/**
 * The signed-in person's own data: profile, children, requests, notifications.
 *
 * Every query is scoped by `req.user.id`, so another person's id reads as "not
 * found" and never as "forbidden", which would confirm that it exists.
 */
export const accountRouter = Router()

accountRouter.use(requireAuth)

const isTimeZone = (value) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })
    return true
  } catch {
    return false
  }
}

accountRouter.patch(
  '/',
  handle(async (req) => {
    const data = parse(
      z
        .object({
          name: requiredText('Your name', 80, 2).optional(),
          accountType: z.enum(['STUDENT', 'PARENT', 'TUTOR']).optional(),
          countryCode,
          city: optionalText(120),
          timezone: optionalText(64).refine((v) => !v || isTimeZone(v), 'Choose a time zone from the list.'),
          emailNotifications: z.boolean().optional(),
        })
        .strict(),
      req.body,
    )
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: PUBLIC_USER_SELECT,
    })
    return { user: toPublicUser(user) }
  }),
)

// --- Children ---------------------------------------------------------------

const CHILD_SELECT = { id: true, name: true, educationLevel: true, grade: true, learningNotes: true }
const childSchema = z
  .object({
    name: requiredText('A first name', 80),
    educationLevel: z.enum(EDUCATION_LEVELS, { error: 'Choose an education level.' }),
    grade: optionalText(40),
    learningNotes: optionalText(1000),
  })
  .strict()

accountRouter.get(
  '/children',
  handle((req) =>
    prisma.childProfile.findMany({
      where: { userId: req.user.id, deletedAt: null },
      select: CHILD_SELECT,
      orderBy: { createdAt: 'asc' },
    }),
  ),
)

accountRouter.post(
  '/children',
  handle(async (req) => {
    const data = parse(childSchema, req.body)
    if ((await prisma.childProfile.count({ where: { userId: req.user.id, deletedAt: null } })) >= 12) {
      throw conflict('TOO_MANY_CHILDREN', 'You can add up to 12 children.')
    }
    return prisma.childProfile.create({ data: { ...data, userId: req.user.id }, select: CHILD_SELECT })
  }, 201),
)

async function ownChild(req) {
  const child = await prisma.childProfile.findFirst({
    where: { id: parse(uuid, req.params.id), userId: req.user.id, deletedAt: null },
    select: { id: true },
  })
  if (!child) throw notFound('Child')
  return child.id
}

accountRouter.patch(
  '/children/:id',
  handle(async (req) =>
    prisma.childProfile.update({
      where: { id: await ownChild(req) },
      data: parse(childSchema.partial(), req.body),
      select: CHILD_SELECT,
    }),
  ),
)

accountRouter.delete(
  '/children/:id',
  handle(async (req) => {
    // Past requests still refer to the row, but what was written about the
    // child has no further use once the parent removes them.
    await prisma.childProfile.update({
      where: { id: await ownChild(req) },
      data: { deletedAt: new Date(), name: 'Removed', grade: null, learningNotes: null },
    })
    return { deleted: true }
  }),
)

// --- Requests ---------------------------------------------------------------

const REQUEST_SELECT = {
  id: true,
  subject: true,
  educationLevel: true,
  description: true,
  learningMode: true,
  location: true,
  countryCode: true,
  city: true,
  preferredDays: true,
  preferredTime: true,
  budget: true,
  additionalInfo: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  child: { select: { id: true, name: true } },
  assignments: {
    where: { status: { in: ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'] } },
    orderBy: { createdAt: 'desc' },
    take: 1,
    select: {
      status: true,
      tutorProfile: { select: { displayName: true, headline: true, slug: true, profilePhotoUrl: true } },
    },
  },
}

function toClientView({ assignments, countryCode: code, ...request }) {
  return { ...request, countryCode: code, country: countryName(code), tutor: assignments[0]?.tutorProfile ?? null }
}

accountRouter.get(
  '/requests',
  handle(async (req) => {
    const query = parse(z.object(pageQuery), req.query)
    const where = { userId: req.user.id, deletedAt: null }
    const [items, total] = await Promise.all([
      prisma.tutorRequest.findMany({
        where,
        select: REQUEST_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...skipTake(query),
      }),
      prisma.tutorRequest.count({ where }),
    ])
    return paginated(items.map(toClientView), query, total)
  }),
)

accountRouter.get(
  '/requests/:id',
  handle(async (req) => {
    const request = await prisma.tutorRequest.findFirst({
      where: { id: parse(uuid, req.params.id), userId: req.user.id, deletedAt: null },
      select: {
        ...REQUEST_SELECT,
        events: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, toStatus: true, note: true, createdAt: true },
        },
        paymentIntents: {
          orderBy: { createdAt: 'desc' },
          select: { id: true, amount: true, currency: true, status: true, createdAt: true },
        },
      },
    })
    if (!request) throw notFound('Request')
    return { ...toClientView(request), onlinePaymentAvailable: isChapaEnabled() }
  }),
)

accountRouter.post(
  '/requests/:id/cancel',
  handle(async (req) => {
    const id = parse(uuid, req.params.id)
    const request = await prisma.tutorRequest.findFirst({
      where: { id, userId: req.user.id, deletedAt: null },
      select: { status: true },
    })
    if (!request) throw notFound('Request')
    if (['IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(request.status)) {
      throw conflict('CANNOT_CANCEL', 'This request can no longer be cancelled here. Please contact us.')
    }
    await setRequestStatus(id, 'CANCELLED', { actorId: req.user.id, note: 'Cancelled by you.' })
    return { cancelled: true }
  }),
)

// --- Notifications ----------------------------------------------------------

accountRouter.get(
  '/notifications',
  handle(async (req) => {
    const query = parse(z.object(pageQuery), req.query)
    const where = { userId: req.user.id }
    const [items, total, unread] = await Promise.all([
      prisma.notification.findMany({
        where,
        select: { id: true, type: true, title: true, body: true, link: true, readAt: true, createdAt: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...skipTake(query),
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { ...where, readAt: null } }),
    ])
    return { ...paginated(items, query, total), unread }
  }),
)

accountRouter.post(
  '/notifications/read',
  handle(async (req) => {
    const { ids } = parse(z.object({ ids: z.array(uuid).max(100).optional() }).strict(), req.body)
    await prisma.notification.updateMany({
      where: { userId: req.user.id, readAt: null, ...(ids && { id: { in: ids } }) },
      data: { readAt: new Date() },
    })
    return { read: true }
  }),
)
