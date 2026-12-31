import { Router } from 'express'
import { z } from 'zod'

import { countryName } from '../../lib/countries.js'
import { HttpError, handle, notFound, paginated, parse, skipTake } from '../../lib/http.js'
import { prisma } from '../../lib/prisma.js'
import { optionalText, pageQuery, uuid } from '../../lib/schemas.js'
import { requireAuth } from '../auth/middleware.js'
import { TUTOR_ACTION_NAMES, actOnAssignment } from '../requests/workflow.js'

/** What a tutor sees: only requests they have personally been offered. */
export const assignmentsRouter = Router()

assignmentsRouter.use(requireAuth)

const SELECT = {
  id: true,
  status: true,
  message: true,
  createdAt: true,
  respondedAt: true,
  startedAt: true,
  completedAt: true,
  request: {
    select: {
      fullName: true,
      phone: true,
      telegramUsername: true,
      email: true,
      subject: true,
      educationLevel: true,
      description: true,
      learningMode: true,
      location: true,
      city: true,
      countryCode: true,
      preferredDays: true,
      preferredTime: true,
      budget: true,
      child: { select: { name: true, educationLevel: true, grade: true, learningNotes: true } },
    },
  },
}

/**
 * Contact details, the exact address and a child's details are released only
 * once the tutor has committed. An offer shows enough to decide and no more.
 */
export function toTutorView({ request, ...assignment }) {
  const committed = ['ACCEPTED', 'IN_PROGRESS'].includes(assignment.status)
  const { fullName, phone, telegramUsername, email, location, child, countryCode, ...need } = request
  return {
    ...assignment,
    request: { ...need, country: countryName(countryCode), clientName: fullName.split(/\s+/)[0] },
    contact: committed ? { fullName, phone, telegramUsername, email, location, child } : null,
  }
}

assignmentsRouter.get(
  '/',
  handle(async (req) => {
    const query = parse(
      z.object({ ...pageQuery, scope: z.enum(['active', 'past', 'all']).default('all') }),
      req.query,
    )
    const where = {
      tutorProfile: { userId: req.user.id },
      ...(query.scope === 'active' && { activeRequestId: { not: null } }),
      ...(query.scope === 'past' && { activeRequestId: null }),
    }
    const [items, total] = await Promise.all([
      prisma.tutorAssignment.findMany({
        where,
        select: SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...skipTake(query),
      }),
      prisma.tutorAssignment.count({ where }),
    ])
    return paginated(items.map(toTutorView), query, total)
  }),
)

async function findOwn(req) {
  const id = parse(uuid, req.params.id)
  const row = await prisma.tutorAssignment.findFirst({
    where: { id, tutorProfile: { userId: req.user.id } },
    select: SELECT,
  })
  if (!row) throw notFound('Assignment')
  return toTutorView(row)
}

assignmentsRouter.get('/:id', handle(findOwn))

assignmentsRouter.post(
  '/:id/:action',
  handle(async (req) => {
    if (!TUTOR_ACTION_NAMES.includes(req.params.action)) {
      throw new HttpError(404, 'NOT_FOUND', 'Endpoint not found.')
    }
    const id = parse(uuid, req.params.id)
    const { reason } = parse(z.object({ reason: optionalText(500) }).strict(), req.body)
    await actOnAssignment(id, req.user.id, req.params.action, { reason })
    return findOwn(req)
  }),
)
