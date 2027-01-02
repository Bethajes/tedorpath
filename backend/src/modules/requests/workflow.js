import { conflict, HttpError, notFound } from '../../lib/http.js'
import { notifyAdmins, notifyUser } from '../../lib/notify.js'
import { prisma } from '../../lib/prisma.js'

/**
 * The tutoring request workflow.
 *
 *   PENDING -> REVIEWING -> MATCHING -> TUTOR_ASSIGNED -> ACCEPTED
 *           -> IN_PROGRESS -> COMPLETED        (CANCELLED from any live state)
 *
 * A request and its assignment change together, in one transaction, here and
 * nowhere else. TUTOR_ASSIGNED and ACCEPTED are facts about an assignment, so
 * they can only be reached by offering a tutor and by that tutor accepting.
 */
export const REQUEST_STATUSES = [
  'PENDING',
  'REVIEWING',
  'MATCHING',
  'TUTOR_ASSIGNED',
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
]
export const ADMIN_SETTABLE = ['PENDING', 'REVIEWING', 'MATCHING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']
/** Still looking for a tutor. */
export const WAITING_FOR_TUTOR = ['PENDING', 'REVIEWING', 'MATCHING']
/** A tutor has been put forward, is teaching, or has finished. */
export const HAS_TUTOR = ['TUTOR_ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED']
const CLOSED = ['COMPLETED', 'CANCELLED']
/** Statuses with nobody assigned: moving here releases a live assignment. */
const UNASSIGNED = ['PENDING', 'REVIEWING', 'MATCHING', 'CANCELLED']

const CLIENT_MESSAGE = {
  REVIEWING: 'Our team is reviewing your request.',
  MATCHING: 'We are looking for the right tutor for you.',
  TUTOR_ASSIGNED: 'We have found a tutor and are waiting for them to confirm.',
  ACCEPTED: 'Your tutor has accepted and will contact you to arrange the first lesson.',
  IN_PROGRESS: 'Your lessons are under way.',
  COMPLETED: 'Your tutoring has been marked as completed.',
  CANCELLED: 'Your request has been cancelled.',
}

async function move(tx, request, toStatus, { actorId = null, note = null } = {}) {
  // The expected current status is part of the condition, so two people acting
  // at the same moment cannot both succeed from the same starting point.
  const { count } = await tx.tutorRequest.updateMany({
    where: { id: request.id, status: request.status, deletedAt: null },
    data: { status: toStatus },
  })
  if (count !== 1) throw conflict('REQUEST_CHANGED', 'This request was just updated. Refresh and try again.')
  await tx.requestEvent.create({
    data: { requestId: request.id, fromStatus: request.status, toStatus, actorId, note },
  })
}

export function tellClient(request, status) {
  if (!request.userId || !CLIENT_MESSAGE[status]) return
  void notifyUser(request.userId, {
    type: 'REQUEST_STATUS',
    title: `Update on your ${request.subject} request`,
    body: CLIENT_MESSAGE[status],
    link: `/dashboard/requests/${request.id}`,
  })
}

const REQUEST = { id: true, userId: true, subject: true, status: true }
const LIVE_ASSIGNMENT = {
  assignments: {
    where: { activeRequestId: { not: null } },
    select: { id: true, status: true, tutorProfile: { select: { userId: true } } },
  },
}

async function load(tx, id) {
  const request = await tx.tutorRequest.findFirst({
    where: { id, deletedAt: null },
    select: { ...REQUEST, ...LIVE_ASSIGNMENT },
  })
  if (!request) throw notFound('Tutor request')
  return request
}

/** An administrator moving a request, or a client cancelling their own. */
export async function setRequestStatus(id, toStatus, { actorId, note, tx: outer } = {}) {
  const run = async (tx) => {
    const request = await load(tx, id)
    if (request.status === toStatus) return { request, changed: false }
    if (CLOSED.includes(request.status) && toStatus !== 'REVIEWING') {
      throw conflict('REQUEST_CLOSED', 'Reopen this request by moving it back to Reviewing first.')
    }

    const [assignment] = request.assignments
    if (assignment) {
      if (UNASSIGNED.includes(toStatus)) {
        await tx.tutorAssignment.update({
          where: { id: assignment.id },
          data: { status: 'WITHDRAWN', activeRequestId: null },
        })
      } else if (assignment.status === 'OFFERED') {
        throw conflict('AWAITING_TUTOR', 'The tutor has not accepted yet, so lessons cannot start or finish.')
      } else if (toStatus === 'IN_PROGRESS') {
        await tx.tutorAssignment.update({
          where: { id: assignment.id },
          data: { status: 'IN_PROGRESS', startedAt: new Date() },
        })
      } else if (toStatus === 'COMPLETED') {
        await tx.tutorAssignment.update({
          where: { id: assignment.id },
          data: { status: 'COMPLETED', completedAt: new Date(), activeRequestId: null },
        })
      }
    }
    await move(tx, request, toStatus, { actorId, note })
    return { request, assignment, changed: true }
  }

  const result = outer ? await run(outer) : await prisma.$transaction(run)
  if (result.changed) {
    if (result.request.userId !== actorId) tellClient(result.request, toStatus)
    if (result.assignment && toStatus !== 'IN_PROGRESS') {
      void notifyUser(result.assignment.tutorProfile.userId, {
        type: 'ASSIGNMENT_UPDATE',
        title: `Update on a ${result.request.subject} assignment`,
        body: toStatus === 'COMPLETED' ? 'This assignment has been completed.' : 'This assignment is no longer active.',
        link: '/tutor/assignments',
      })
    }
  }
  return result
}

/** Offers a request to an approved tutor. */
export async function offerToTutor(requestId, tutorProfileId, { actorId, message, audit }) {
  let result
  try {
    result = await prisma.$transaction(async (tx) => {
      const request = await load(tx, requestId)
      if (CLOSED.includes(request.status)) {
        throw conflict('REQUEST_CLOSED', 'This request is closed. Move it back to Reviewing first.')
      }
      if (request.assignments.length > 0) {
        throw conflict('ALREADY_ASSIGNED', 'A tutor is already assigned. Release them before choosing another.')
      }
      const tutor = await tx.tutorProfile.findFirst({
        where: { id: tutorProfileId, profileStatus: 'APPROVED', user: { status: 'ACTIVE' } },
        select: { id: true, userId: true },
      })
      if (!tutor) throw new HttpError(422, 'TUTOR_NOT_AVAILABLE', 'Only approved tutors can be assigned.')
      if (tutor.userId === request.userId) {
        throw new HttpError(422, 'TUTOR_NOT_AVAILABLE', 'This tutor made the request themselves.')
      }
      const assignment = await tx.tutorAssignment.create({
        data: { requestId, tutorProfileId, activeRequestId: requestId, assignedById: actorId, message },
        select: { id: true },
      })
      await move(tx, request, 'TUTOR_ASSIGNED', { actorId })
      await audit?.(tx, assignment.id)
      return { request, tutor, assignment }
    })
  } catch (error) {
    // Two admins assigning at once: the unique index picks the winner.
    if (error?.code === 'P2002') {
      throw conflict('ALREADY_ASSIGNED', 'Another administrator has just assigned a tutor.')
    }
    throw error
  }
  tellClient(result.request, 'TUTOR_ASSIGNED')
  void notifyUser(result.tutor.userId, {
    type: 'NEW_ASSIGNMENT',
    title: `New ${result.request.subject} request for you`,
    body: 'Please open it and accept or decline.',
    link: `/tutor/assignments/${result.assignment.id}`,
  })
  return result.assignment
}

const TUTOR_ACTIONS = {
  accept: { from: ['OFFERED'], to: 'ACCEPTED', request: 'ACCEPTED' },
  decline: { from: ['OFFERED'], to: 'DECLINED', request: 'MATCHING' },
  start: { from: ['ACCEPTED'], to: 'IN_PROGRESS', request: 'IN_PROGRESS' },
  complete: { from: ['IN_PROGRESS'], to: 'COMPLETED', request: 'COMPLETED' },
}
export const TUTOR_ACTION_NAMES = Object.keys(TUTOR_ACTIONS)

/** The assigned tutor acting on their own assignment. */
export async function actOnAssignment(assignmentId, userId, action, { reason } = {}) {
  const rule = TUTOR_ACTIONS[action]
  const { request } = await prisma.$transaction(async (tx) => {
    // Ownership is part of the lookup: another tutor's id is simply not found.
    const assignment = await tx.tutorAssignment.findFirst({
      where: { id: assignmentId, tutorProfile: { userId, profileStatus: 'APPROVED' } },
      select: { id: true, status: true, request: { select: REQUEST } },
    })
    if (!assignment) throw notFound('Assignment')
    if (!rule.from.includes(assignment.status)) {
      throw conflict('INVALID_STATE', 'This assignment can no longer be changed that way.')
    }
    const now = new Date()
    const { count } = await tx.tutorAssignment.updateMany({
      where: { id: assignment.id, status: assignment.status },
      data: {
        status: rule.to,
        ...(action === 'accept' && { respondedAt: now }),
        ...(action === 'decline' && { respondedAt: now, declineReason: reason, activeRequestId: null }),
        ...(action === 'start' && { startedAt: now }),
        ...(action === 'complete' && { completedAt: now, activeRequestId: null }),
      },
    })
    if (count !== 1) throw conflict('INVALID_STATE', 'This assignment was just updated. Refresh and try again.')
    await move(tx, assignment.request, rule.request, { actorId: userId })
    return assignment
  })

  tellClient(request, rule.request)
  void notifyAdmins({
    type: 'ASSIGNMENT_UPDATE',
    title: `Tutor response: ${rule.to.toLowerCase().replace('_', ' ')}`,
    body: `A ${request.subject} assignment has been updated by the tutor.`,
    link: `/admin/requests/${request.id}`,
  })
}
