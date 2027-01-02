import { audit } from '../../lib/audit.js'
import { countryName } from '../../lib/countries.js'
import { prisma } from '../../lib/prisma.js'
import { HAS_TUTOR, WAITING_FOR_TUTOR, offerToTutor, setRequestStatus } from '../requests/workflow.js'
import { defaultMarket, toRate } from '../tutors/service.js'

/**
 * Database access for the admin dashboard.
 *
 * Every query selects explicit columns. `adminNotes` is included only for the
 * detail endpoint so list views stay light, and no list endpoint ever returns
 * contact details that the table does not need.
 */

/**
 * The tutor a client picked, when they picked one.
 *
 * A request that came from a tutor's profile is aimed at that tutor, and an
 * admin triaging the queue has to know that: it decides who the request should
 * go to and whether it should go to them at all. Without it the queue showed
 * only "Mathematics / High School" and the fact that someone had already chosen
 * a tutor was invisible.
 *
 * `onDelete: SetNull` on the relation means a deleted profile leaves the request
 * readable with a null tutor, so this has to tolerate the absent case rather
 * than assume the join always resolves.
 */
const TUTOR_INCLUDE = {
  select: {
    id: true,
    displayName: true,
    headline: true,
    profileStatus: true,
  },
}

/**
 * Flattens the joined profile into a `tutor` object or null.
 *
 * The raw `tutorProfile` key is dropped so the response shape is the same whether
 * a request was aimed at a tutor or not — a client reading `request.tutor?.id`
 * should not have to know which column it came from.
 *
 * The subjects a request asked for are flattened the same way: the join rows
 * become names, so the detail screen shows "Mathematics, Physics" rather than a
 * list of ids. A request from before multi-select has no join rows and keeps an
 * empty list alongside its `subject` text.
 */
function shapeTutor(request) {
  const { tutorProfile, subjects, budgetAmount, ...rest } = request
  return {
    ...rest,
    ...('countryCode' in rest && { country: countryName(rest.countryCode) }),
    // Decimal serialises as a string; the amount is what the client typed.
    budgetAmount: budgetAmount == null ? null : Number(budgetAmount),
    // Only the detail view selects the join.
    subjects: (subjects ?? []).map((row) => row.subject.name),
    tutor: tutorProfile
      ? {
          id: tutorProfile.id,
          displayName: tutorProfile.displayName,
          headline: tutorProfile.headline,
          profileStatus: tutorProfile.profileStatus,
        }
      : null,
  }
}

const LIST_COLUMNS = {
  id: true,
  fullName: true,
  subject: true,
  educationLevel: true,
  learningMode: true,
  status: true,
  createdAt: true,
  // Where the client is, which decides the currency and the timezone of any
  // budget they quoted. Null on requests from before the wizard.
  countryCode: true,
  // Which market the request was made in, so a moderator can see whether the
  // requester was after a local or an international price without inferring it
  // from the country again — and so the two cannot disagree if that mapping changes.
  market: true,
  // Which tutor the client chose, if any. Requirement 13.1
  tutorProfileId: true,
  tutorProfile: TUTOR_INCLUDE,
  // The tutor actually put forward, who may be somebody else.
  assignments: {
    where: { status: { notIn: ['DECLINED', 'WITHDRAWN'] } },
    orderBy: { createdAt: 'desc' },
    take: 1,
    select: { status: true, tutorProfile: { select: { id: true, displayName: true, headline: true } } },
  },
}

/**
 * Subjects a request asked for.
 *
 * Only the name is selected: the detail screen lists what was asked for, and a
 * slug would be an id the person reading it has no use for.
 */
const REQUEST_SUBJECT_INCLUDE = {
  select: { subject: { select: { name: true } } },
  orderBy: { subject: { name: 'asc' } },
}

const DETAIL_COLUMNS = {
  id: true,
  fullName: true,
  phone: true,
  telegramUsername: true,
  email: true,
  subject: true,
  educationLevel: true,
  description: true,
  learningMode: true,
  location: true,
  preferredDays: true,
  preferredTime: true,
  budget: true,
  additionalInfo: true,
  status: true,
  adminNotes: true,
  createdAt: true,
  updatedAt: true,
  // Everything the wizard collects beyond the original form. An admin triaging
  // the queue needs the country (to know the currency) and the timezone (to
  // know when "18:00" actually is), and the goal tells them who to send.
  countryCode: true,
  // Which market the request was made in, so a moderator can see whether the
  // requester was after a local or an international price without inferring it
  // from the country again — and so the two cannot disagree if that mapping changes.
  market: true,
  timezone: true,
  educationLevelCode: true,
  subjectOther: true,
  subjects: REQUEST_SUBJECT_INCLUDE,
  learningGoal: true,
  learningGoalOther: true,
  preferredDayNames: true,
  preferredTimeRanges: true,
  budgetAmount: true,
  budgetCurrency: true,
  // The chosen tutor, named on the detail view so an admin can route the
  // request without opening the tutor's profile first. Requirement 13.1
  tutorProfileId: true,
  tutorProfile: TUTOR_INCLUDE,
  userId: true,
  city: true,
  child: { select: { name: true, educationLevel: true, grade: true, learningNotes: true } },
  assignments: {
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      status: true,
      message: true,
      declineReason: true,
      createdAt: true,
      respondedAt: true,
      tutorProfile: { select: { id: true, displayName: true, slug: true, contactPhone: true } },
    },
  },
  events: {
    orderBy: { createdAt: 'asc' },
    select: { id: true, fromStatus: true, toStatus: true, note: true, createdAt: true },
  },
  paymentIntents: {
    orderBy: { createdAt: 'desc' },
    select: { id: true, amount: true, currency: true, status: true, createdAt: true },
  },
}

/** Case-insensitive "contains" across the searchable client/subject columns. */
function searchFilter(term) {
  if (!term) return undefined
  return {
    OR: [
      { fullName: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term, mode: 'insensitive' } },
      { email: { contains: term, mode: 'insensitive' } },
      { telegramUsername: { contains: term, mode: 'insensitive' } },
      { subject: { contains: term, mode: 'insensitive' } },
      // The chosen tutor's name. An admin asked "what did Bethel get asked for?"
      // should find it by typing "Bethel", not by reading every row looking for
      // a tutor they have to recognise from a column they cannot see.
      { tutorProfile: { displayName: { contains: term, mode: 'insensitive' } } },
    ],
  }
}

export async function listTutorRequests({ page, limit, status, matched, search }) {
  const where = {
    deletedAt: null,
    ...(matched && { AND: [{ status: { in: matched === 'yes' ? HAS_TUTOR : WAITING_FOR_TUTOR } }] }),
    ...(status && status !== 'all' ? { status } : {}),
    ...(searchFilter(search) ?? {}),
  }

  const [items, total] = await Promise.all([
    prisma.tutorRequest.findMany({
      where,
      select: LIST_COLUMNS,
      // Newest first, with id as a stable tiebreaker for equal timestamps.
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.tutorRequest.count({ where }),
  ])

  return {
    items: items.map(({ assignments, ...item }) => ({
      ...shapeTutor(item),
      assignedTutor: assignments[0] ? { ...assignments[0].tutorProfile, status: assignments[0].status } : null,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  }
}

/**
 * Counts per status, computed from the database.
 *
 * `tutorApplications` is the one number here that is not about requests. It
 * exists because a tutor application waiting for review is invisible on a
 * dashboard built only from `TutorRequest`: an admin sees a wall of zeroes and
 * concludes nothing has arrived, when in fact someone is waiting on them. The
 * tutor-facing statuses are counted separately and never mixed into `total`.
 */
export async function getRequestStats() {
  const [total, grouped, tutorApplications] = await Promise.all([
    prisma.tutorRequest.count({ where: { deletedAt: null } }),
    prisma.tutorRequest.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } }),
    prisma.tutorProfile.groupBy({ by: ['profileStatus'], _count: { _all: true } }),
  ])

  const byStatus = Object.fromEntries(
    grouped.map((row) => [row.status, row._count._all]),
  )
  const byProfileStatus = Object.fromEntries(
    tutorApplications.map((row) => [row.profileStatus, row._count._all]),
  )

  return {
    total,
    PENDING: byStatus.PENDING ?? 0,
    REVIEWING: byStatus.REVIEWING ?? 0,
    MATCHING: byStatus.MATCHING ?? 0,
    TUTOR_ASSIGNED: byStatus.TUTOR_ASSIGNED ?? 0,
    ACCEPTED: byStatus.ACCEPTED ?? 0,
    IN_PROGRESS: byStatus.IN_PROGRESS ?? 0,
    COMPLETED: byStatus.COMPLETED ?? 0,
    CANCELLED: byStatus.CANCELLED ?? 0,
    tutorApplications: {
      total: tutorApplications.reduce((sum, row) => sum + row._count._all, 0),
      PENDING_REVIEW: byProfileStatus.PENDING_REVIEW ?? 0,
      NEEDS_INFORMATION: byProfileStatus.NEEDS_INFORMATION ?? 0,
      APPROVED: byProfileStatus.APPROVED ?? 0,
    },
  }
}

export async function getTutorRequest(id) {
  const request = await prisma.tutorRequest.findFirst({
    where: { id, deletedAt: null },
    select: DETAIL_COLUMNS,
  })

  return request ? shapeTutor(request) : null
}

/** Applies only what an admin may change: the workflow state and internal notes. */
export async function updateTutorRequest(id, { status, adminNotes, note }, req) {
  if (status !== undefined) {
    await prisma.$transaction(async (tx) => {
      const { changed, request } = await setRequestStatus(id, status, { actorId: req.user.id, note, tx })
      if (changed) await audit(req, 'REQUEST_STATUS_CHANGED', 'TutorRequest', id, { from: request.status, to: status }, tx)
    })
  }
  if (adminNotes !== undefined) {
    const { count } = await prisma.tutorRequest.updateMany({ where: { id, deletedAt: null }, data: { adminNotes } })
    if (count !== 1) return null
  }
  return getTutorRequest(id)
}

export async function assignTutor(id, { tutorProfileId, message }, req) {
  await offerToTutor(id, tutorProfileId, {
    actorId: req.user.id,
    message,
    audit: (tx, assignmentId) => audit(req, 'REQUEST_ASSIGNED', 'TutorRequest', id, { tutorProfileId, assignmentId }, tx),
  })
  return getTutorRequest(id)
}

/**
 * The levels a tutor would list for the level a client chose.
 *
 * The wizard offers each country's own stages ("Grades 9–10"), while tutors pick
 * from five broad ones, so the stage is what the two have in common.
 */
const TUTOR_LEVELS_BY_STAGE = {
  Primary: ['Primary School'],
  // Grades 6 to 8 sit across both.
  'Junior Secondary': ['Primary School', 'High School'],
  'Senior Secondary': ['High School'],
  'Technical & Vocational': ['University', 'Adult Learning'],
  'Higher Education': ['University'],
  'Adult Learning': ['Adult Learning'],
}

async function tutorLevelsFor({ educationLevel, educationLevelCode }) {
  if (!educationLevelCode) return [educationLevel]
  const level = await prisma.educationLevel.findUnique({ where: { code: educationLevelCode }, select: { stage: true } })
  return [educationLevel, ...(TUTOR_LEVELS_BY_STAGE[level?.stage] ?? [])]
}

/**
 * Approved tutors ranked for one request.
 *
 * The rules are deliberately plain so an admin can see why somebody is listed:
 * they must teach the subject, and each further match is named.
 */
export async function suggestTutors(id, search) {
  const request = await prisma.tutorRequest.findFirst({
    where: { id, deletedAt: null },
    select: {
      subject: true,
      subjects: { select: { subject: { select: { name: true } } } },
      educationLevel: true,
      educationLevelCode: true,
      learningMode: true,
      countryCode: true,
      city: true,
      market: true,
      tutorProfileId: true,
      assignments: { where: { status: 'DECLINED' }, select: { tutorProfileId: true } },
    },
  })
  if (!request) return null

  // The wizard can ask for several subjects at once.
  const wanted = request.subjects.length ? request.subjects.map((row) => row.subject.name) : [request.subject]
  const levels = await tutorLevelsFor(request)
  const market = request.market ?? (await defaultMarket()).code

  const tutors = await prisma.tutorProfile.findMany({
    where: {
      profileStatus: 'APPROVED',
      user: { status: 'ACTIVE' },
      id: { notIn: request.assignments.map((row) => row.tutorProfileId) },
      ...(search
        ? { displayName: { contains: search, mode: 'insensitive' } }
        : {
            OR: [
              { subjects: { some: { subject: { name: { in: wanted } } } } },
              ...(request.tutorProfileId ? [{ id: request.tutorProfileId }] : []),
            ],
          }),
    },
    select: {
      id: true,
      displayName: true,
      headline: true,
      city: true,
      countryCode: true,
      teachingMode: true,
      studentLevels: true,
      rates: { where: { marketCode: market }, select: { amount: true } },
      verificationStatus: true,
      subjects: { select: { subject: { select: { name: true } } } },
      _count: { select: { assignments: { where: { activeRequestId: { not: null } } } } },
    },
    orderBy: { updatedAt: 'desc' },
    take: 200,
  })

  const sameText = (a, b) => Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase())
  return tutors
    .map(({ subjects, rates, _count, ...tutor }) => {
      const reasons = []
      let score = 0
      const add = (points, reason) => {
        score += points
        reasons.push(reason)
      }
      if (tutor.id === request.tutorProfileId) add(10, 'Chosen by the client')
      const taught = subjects.map((row) => row.subject.name).filter((name) => wanted.includes(name))
      if (taught.length) add(3 + taught.length, `Teaches ${taught.join(', ')}`)
      if (tutor.studentLevels.some((level) => levels.includes(level))) add(3, request.educationLevel)
      if (request.learningMode === 'Online' && tutor.teachingMode !== 'IN_PERSON') add(2, 'Teaches online')
      if (request.learningMode === 'In-person' && tutor.teachingMode !== 'ONLINE') add(2, 'Teaches in person')
      if (sameText(tutor.city, request.city)) add(2, `In ${tutor.city}`)
      else if (request.countryCode && tutor.countryCode === request.countryCode) add(1, 'Same country')
      if (tutor.verificationStatus === 'VERIFIED') add(1, 'Verified')
      return {
        ...tutor,
        // In the currency this client was shown prices in.
        hourlyRate: toRate(rates[0]?.amount),
        currency: market,
        country: countryName(tutor.countryCode),
        activeAssignments: _count.assignments,
        reasons,
        score,
      }
    })
    .sort((a, b) => b.score - a.score || a.activeAssignments - b.activeAssignments)
    .slice(0, 20)
}

/**
 * Removes a request from every list.
 *
 * A soft delete: assignments and payments still refer to the row. Any live
 * assignment is released first so no tutor is left holding a hidden request.
 */
export async function deleteTutorRequest(id, req) {
  return prisma.$transaction(async (tx) => {
    const live = await tx.tutorAssignment.updateMany({
      where: { activeRequestId: id },
      data: { status: 'WITHDRAWN', activeRequestId: null },
    })
    const { count } = await tx.tutorRequest.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
    })
    if (count > 0) await audit(req, 'REQUEST_DELETED', 'TutorRequest', id, { releasedAssignments: live.count }, tx)
    return count > 0
  })
}
