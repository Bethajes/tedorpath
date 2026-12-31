import { Router } from 'express'
import { z } from 'zod'

import { audit } from '../../lib/audit.js'
import { HttpError, handle, notFound, paginated, parse, skipTake } from '../../lib/http.js'
import { prisma } from '../../lib/prisma.js'
import { pageQuery, searchText, uuid } from '../../lib/schemas.js'
import { requireAdmin } from '../../middleware/adminAuth.js'

/** Accounts, the dashboard overview and the audit trail. */
export const adminUsersRouter = Router()

adminUsersRouter.use(requireAdmin)

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  accountType: true,
  status: true,
  countryCode: true,
  city: true,
  createdAt: true,
  emailVerifiedAt: true,
  tutorProfile: { select: { id: true, profileStatus: true } },
  _count: { select: { tutorRequests: true, children: true } },
}

adminUsersRouter.get(
  '/overview',
  handle(async () => {
    const [accounts, tutors, requests, assignments, payouts, messages] = await Promise.all([
      prisma.user.groupBy({ by: ['accountType'], where: { role: { not: 'ADMIN' } }, _count: { _all: true } }),
      prisma.tutorProfile.groupBy({ by: ['profileStatus'], _count: { _all: true } }),
      prisma.tutorRequest.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } }),
      prisma.tutorAssignment.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.payoutRequest.count({ where: { status: 'PENDING' } }),
      prisma.contactMessage.count({ where: { handledAt: null } }),
    ])
    const by = (rows, key) => Object.fromEntries(rows.map((row) => [row[key], row._count._all]))
    const account = by(accounts, 'accountType')
    const tutor = by(tutors, 'profileStatus')
    const request = by(requests, 'status')
    const assignment = by(assignments, 'status')
    return {
      students: account.STUDENT ?? 0,
      parents: account.PARENT ?? 0,
      tutors: tutors.reduce((sum, row) => sum + row._count._all, 0),
      approvedTutors: tutor.APPROVED ?? 0,
      pendingApplications: tutor.PENDING_REVIEW ?? 0,
      pendingRequests: (request.PENDING ?? 0) + (request.REVIEWING ?? 0) + (request.MATCHING ?? 0),
      activeAssignments: (assignment.ACCEPTED ?? 0) + (assignment.IN_PROGRESS ?? 0),
      awaitingTutor: assignment.OFFERED ?? 0,
      completedAssignments: assignment.COMPLETED ?? 0,
      pendingPayouts: payouts,
      unreadMessages: messages,
    }
  }),
)

adminUsersRouter.get(
  '/users',
  handle(async (req) => {
    const query = parse(
      z.object({
        ...pageQuery,
        q: searchText,
        type: z.enum(['all', 'STUDENT', 'PARENT', 'TUTOR', 'ADMIN']).default('all'),
        status: z.enum(['all', 'ACTIVE', 'SUSPENDED']).default('all'),
      }),
      req.query,
    )
    const where = {
      ...(query.type === 'ADMIN' ? { role: 'ADMIN' } : query.type !== 'all' && { accountType: query.type }),
      ...(query.status !== 'all' && { status: query.status }),
      ...(query.q && {
        OR: [
          { name: { contains: query.q, mode: 'insensitive' } },
          { email: { contains: query.q, mode: 'insensitive' } },
        ],
      }),
    }
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: USER_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...skipTake(query),
      }),
      prisma.user.count({ where }),
    ])
    return paginated(items, query, total)
  }),
)

adminUsersRouter.patch(
  '/users/:id',
  handle(async (req) => {
    const id = parse(uuid, req.params.id)
    const data = parse(
      z
        .object({
          status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
          role: z.enum(['CLIENT', 'TUTOR', 'ADMIN']).optional(),
        })
        .strict()
        .refine((value) => value.status || value.role, 'Nothing to change.'),
      req.body,
    )
    // Also what guarantees at least one working admin always remains: the one
    // making this request.
    if (id === req.user.id) {
      throw new HttpError(422, 'OWN_ACCOUNT', 'You cannot change your own role or status.')
    }
    const before = await prisma.user.findUnique({ where: { id }, select: { role: true, status: true } })
    if (!before) throw notFound('User')

    return prisma.$transaction(async (tx) => {
      const user = await tx.user.update({ where: { id }, data, select: USER_SELECT })
      if (data.status === 'SUSPENDED') {
        await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      }
      if (data.status && data.status !== before.status) {
        await audit(req, data.status === 'SUSPENDED' ? 'USER_SUSPENDED' : 'USER_REACTIVATED', 'User', id, null, tx)
      }
      if (data.role && data.role !== before.role) {
        await audit(req, 'ROLE_CHANGED', 'User', id, { from: before.role, to: data.role }, tx)
      }
      return user
    })
  }),
)

adminUsersRouter.get(
  '/audit-logs',
  handle(async (req) => {
    const query = parse(
      z.object({ ...pageQuery, action: z.string().max(80).optional(), entityId: z.string().max(64).optional() }),
      req.query,
    )
    const where = {
      ...(query.action && { action: query.action }),
      ...(query.entityId && { entityId: query.entityId }),
    }
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], ...skipTake(query) }),
      prisma.auditLog.count({ where }),
    ])
    return paginated(items, query, total)
  }),
)
