import { countrySlug, toPlaceSlug } from '../../lib/countries.js'
import { notifyAdmins, notifyUser } from '../../lib/notify.js'
import { prisma } from '../../lib/prisma.js'
import { listMarkets, toRate } from '../tutors/service.js'
import { assignSlug } from './slug.js'
import { validateProfileCompleteness } from './validation.js'

/** Columns a tutor may write. Anything not listed here cannot be written. */
const WRITABLE = [
  'displayName', 'headline', 'bio', 'location', 'profilePhotoUrl', 'teachingMode', 'studentLevels',
  'languages', 'availability', 'experience', 'education', 'countryCode', 'city', 'experienceYears', 'qualificationLevel', 'gender', 'availableDays', 'availableTimes', 'institution',
  'fieldOfStudy', 'department', 'contactPhone', 'grade8Result', 'grade12Result', 'entranceExamResult',
]

/** What an administrator checked when they marked a tutor as verified. */
const VERIFIED_CLAIMS = [
  'displayName', 'education', 'qualificationLevel', 'institution', 'fieldOfStudy', 'department',
  'grade8Result', 'grade12Result', 'entranceExamResult',
]

function toColumns(data) {
  const columns = Object.fromEntries(
    WRITABLE.filter((key) => data[key] !== undefined).map((key) => [key, data[key]]),
  )
  if (data.city !== undefined) columns.citySlug = data.city ? toPlaceSlug(data.city) || null : null
  return columns
}

const WITH_SUBJECTS = { subjects: { include: { subject: true } }, rates: true }

/** A submitted price for a market we do not sell in. */
class UnsupportedMarket extends Error {
  constructor(codes) {
    super(`Unsupported market: ${codes.join(', ')}`)
    this.fields = codes.map((code) => ({ field: `rates.${code}`, message: `We do not offer prices in ${code}.` }))
  }
}

/**
 * The submitted prices as rows, or null when the request says nothing about them,
 * so that editing something else can never wipe a tutor's prices.
 *
 * `rates` is a map keyed by market, so a new market is a row in `markets` and not
 * a change here. `hourlyRateEtb` and `hourlyRateUsd` are the older shape, still
 * accepted from a page a tutor already has open. A market sent as null gets no
 * row: "I do not sell there" is not the same as a price of zero.
 */
async function rateRows({ rates, hourlyRateEtb, hourlyRateUsd }) {
  const submitted = { ...rates }
  if (hourlyRateEtb !== undefined) submitted.ETB = hourlyRateEtb
  if (hourlyRateUsd !== undefined) submitted.USD = hourlyRateUsd
  if (Object.keys(submitted).length === 0) return null

  const offered = new Set((await listMarkets()).map((market) => market.code))
  const unknown = Object.keys(submitted).filter((code) => !offered.has(code))
  if (unknown.length > 0) throw new UnsupportedMarket(unknown)

  return Object.entries(submitted)
    .filter(([, amount]) => amount != null)
    .map(([marketCode, amount]) => ({ marketCode, amount }))
}

const ratesMap = (rates) => Object.fromEntries(rates.map((rate) => [rate.marketCode, toRate(rate.amount)]))

const invalidRates = (error) => ({
  success: false,
  code: 'VALIDATION_ERROR',
  message: 'Please check the rate fields.',
  fields: error.fields,
})

/**
 * The owner's own view. Internal admin notes and the checklist stay out. It
 * carries every price the tutor set; visitors only ever get one of them.
 */
function toOwnProfile(profile) {
  const rates = ratesMap(profile.rates)
  return {
    id: profile.id,
    slug: profile.slug,
    ...Object.fromEntries(WRITABLE.map((key) => [key, profile[key]])),
    rates,
    hourlyRateEtb: rates.ETB ?? null,
    hourlyRateUsd: rates.USD ?? null,
    countrySlug: countrySlug(profile.countryCode),
    profileStatus: profile.profileStatus,
    verificationStatus: profile.verificationStatus,
    applicationReference: profile.applicationReference,
    rejectionReason: profile.rejectionReason,
    adminMessage: profile.adminMessage,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
    subjects: profile.subjects.map((ps) => ps.subject),
  }
}

/**
 * TutorProfile service layer.
 *
 * Handles business logic for tutor profile management.
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7
 */

/**
 * Create a new tutor profile for a user.
 *
 * Requirements: 6.1, 6.2
 * - Creates profile with profileStatus: DRAFT
 * - Returns 409 if profile already exists for userId
 *
 * @param {string} userId - User ID creating the profile
 * @param {object} data - Validated profile data from validation.js
 * @returns {Promise<{success: true, data: object}|{success: false, code: string, message: string, fields?: Array<string>}>}
 */
export async function createTutorProfile(userId, data) {
  try {
    // Check if user already has a profile
    const existingProfile = await prisma.tutorProfile.findUnique({
      where: { userId },
    })

    if (existingProfile) {
      return {
        success: false,
        code: 'PROFILE_ALREADY_EXISTS',
        message: 'User already has a tutor profile.',
      }
    }

    // Checked before anything is written, and written in the same statement, so a
    // rejected price never leaves a profile behind without one.
    const rates = await rateRows(data)

    const profile = await prisma.tutorProfile.create({
      data: {
        // Placeholder until the teaching step of the wizard is saved.
        teachingMode: 'ONLINE',
        studentLevels: [],
        ...toColumns(data),
        userId,
        // Status is never taken from the request.
        profileStatus: 'DRAFT',
        verificationStatus: 'UNVERIFIED',
        ...(rates?.length && { rates: { create: rates } }),
        ...(data.subjectIds?.length && {
          subjects: { create: data.subjectIds.map((id) => ({ subject: { connect: { id } } })) },
        }),
      },
      include: WITH_SUBJECTS,
    })

    return { success: true, data: toOwnProfile(profile) }
  } catch (error) {
    if (error instanceof UnsupportedMarket) return invalidRates(error)
    console.error('Error creating tutor profile:', error)
    return {
      success: false,
      code: 'INTERNAL_ERROR',
      message: 'Failed to create tutor profile.',
    }
  }
}

/**
 * Update a tutor profile.
 *
 * Requirements 6.3, 6.4
 * - Partial update (only specified fields)
 * - Verifies ownership server-side: the target is always derived from the
 *   session user, never from the request body. A `userId` in the body is only
 *   an assertion of intent; if it names somebody else the request is refused
 *   with FORBIDDEN rather than quietly redirected at the caller's own profile.
 *
 * @param {string} userId - Authenticated user ID from the session
 * @param {object} data - Validated partial update data
 * @returns {Promise<{success: true, data: object}|{success: false, code: string, message: string}>}
 */
export async function updateTutorProfile(userId, data) {
  try {
    // Requirement 6.4: refuse a tampered identifier before touching the database.
    if (data.userId !== undefined && data.userId !== userId) {
      return {
        success: false,
        code: 'FORBIDDEN',
        message: 'You can only update your own tutor profile.',
      }
    }

    // Ownership is established by the lookup key itself: the profile addressed
    // is always the one owned by the session user.
    const profile = await prisma.tutorProfile.findUnique({
      where: { userId },
      include: WITH_SUBJECTS,
    })

    if (!profile) {
      return {
        success: false,
        code: 'PROFILE_NOT_FOUND',
        message: 'Tutor profile not found.',
      }
    }

    const updateData = toColumns(data)

    // The badge vouches for what was checked. Changing one of those facts puts
    // the profile back to unverified until someone checks the new claim.
    const claimChanged = VERIFIED_CLAIMS.some(
      (key) => key in updateData && (updateData[key] ?? null) !== (profile[key] ?? null),
    )
    const losesBadge = profile.verificationStatus === 'VERIFIED' && claimChanged
    if (losesBadge) {
      updateData.verificationStatus = 'UNVERIFIED'
      updateData.verifiedAt = null
    }

    // Removed and re-created inside the same statement, so a bad subject id
    // cannot leave the tutor with no subjects at all.
    if (data.subjectIds !== undefined) {
      updateData.subjects = {
        deleteMany: {},
        create: [...new Set(data.subjectIds)].map((id) => ({ subject: { connect: { id } } })),
      }
    }

    // The stored set becomes exactly what was sent, so a market the tutor drops
    // does not linger from an earlier draft.
    const rates = await rateRows(data)
    if (rates) updateData.rates = { deleteMany: {}, create: rates }

    const updatedProfile = await prisma.tutorProfile.update({
      where: { userId },
      data: updateData,
      include: WITH_SUBJECTS,
    })

    if (losesBadge) {
      void notifyAdmins({
        type: 'REVERIFY_TUTOR',
        title: 'A verified tutor changed their credentials',
        body: 'Their verified badge has been removed until the new details are checked.',
        link: `/admin/tutors/${profile.id}`,
      })
    }

    return { success: true, data: toOwnProfile(updatedProfile) }
  } catch (error) {
    if (error instanceof UnsupportedMarket) return invalidRates(error)
    console.error('Error updating tutor profile:', error)
    return {
      success: false,
      code: 'INTERNAL_ERROR',
      message: 'Failed to update tutor profile.',
    }
  }
}

/**
 * Get the authenticated user's tutor profile.
 *
 * Requirements: 6.5
 * - Returns full profile including draft fields
 *
 * @param {string} userId - User ID
 * @returns {Promise<{success: true, data: object}|{success: false, code: string, message: string}>}
 */
export async function getMyTutorProfile(userId) {
  try {
    const profile = await prisma.tutorProfile.findUnique({
      where: { userId },
      include: WITH_SUBJECTS,
    })

    if (!profile) {
      return {
        success: false,
        code: 'PROFILE_NOT_FOUND',
        message: 'Tutor profile not found.',
      }
    }

    return { success: true, data: toOwnProfile(profile) }
  } catch (error) {
    console.error('Error fetching tutor profile:', error)
    return {
      success: false,
      code: 'INTERNAL_ERROR',
      message: 'Failed to fetch tutor profile.',
    }
  }
}

/**
 * Next application reference, TT-YYYY-NNNNNN.
 *
 * The advisory lock makes submissions take turns; it is released when the
 * transaction ends. The highest number is used rather than a count, because a
 * count goes backwards when an account is deleted and then repeats a reference.
 */
async function generateApplicationReference(tx) {
  const prefix = `TT-${new Date().getFullYear()}-`
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('tutor_application_reference'))`
  const last = await tx.tutorProfile.findFirst({
    where: { applicationReference: { startsWith: prefix } },
    orderBy: { applicationReference: 'desc' },
    select: { applicationReference: true },
  })
  const next = last ? Number(last.applicationReference.slice(prefix.length)) + 1 : 1
  return prefix + String(next).padStart(6, '0')
}

/**
 * Submit a tutor profile for review.
 *
 * Requirements: 6.6, 6.7, 20.1, 20.2, 20.5, 20.6, 25.4, 25.5, 28.4, 28.5, 28.6
 * - Accepts profileStatus in ['DRAFT', 'REJECTED', 'NEEDS_INFORMATION']
 * - Returns ALREADY_UNDER_REVIEW for PENDING_REVIEW
 * - Returns ALREADY_APPROVED for APPROVED
 * - Generates applicationReference (TT-YYYY-NNNNNN) on first submission
 * - Retains existing applicationReference on resubmission
 * - Validates completeness before transitioning to PENDING_REVIEW
 *
 * @param {string} userId - User ID
 * @returns {Promise<{success: true, data: object}|{success: false, code: string, message: string, fields?: Array<string>}>}
 */
export async function submitTutorProfile(userId) {
  try {
    // Get full profile with subjects
    const profile = await prisma.tutorProfile.findUnique({
      where: { userId },
      include: WITH_SUBJECTS,
    })

    if (!profile) {
      return {
        success: false,
        code: 'PROFILE_NOT_FOUND',
        message: 'Tutor profile not found.',
      }
    }

    // Guard: only DRAFT, REJECTED, and NEEDS_INFORMATION may submit
    if (profile.profileStatus === 'PENDING_REVIEW') {
      return {
        success: false,
        code: 'ALREADY_UNDER_REVIEW',
        message: 'Profile is already under review.',
      }
    }

    if (profile.profileStatus === 'APPROVED') {
      return {
        success: false,
        code: 'ALREADY_APPROVED',
        message: 'Profile is already approved.',
      }
    }

    if (profile.profileStatus === 'SUSPENDED') {
      return {
        success: false,
        code: 'INVALID_STATUS',
        message: 'Suspended profiles cannot be resubmitted.',
      }
    }

    // Validate completeness
    const missingFields = validateProfileCompleteness({
      displayName: profile.displayName,
      headline: profile.headline,
      bio: profile.bio,
      teachingMode: profile.teachingMode,
      rates: ratesMap(profile.rates),
      countryCode: profile.countryCode,
      city: profile.city,
      contactPhone: profile.contactPhone,
      subjects: profile.subjects,
      studentLevels: profile.studentLevels,
    })

    if (missingFields.length > 0) {
      return {
        success: false,
        code: 'INCOMPLETE_PROFILE',
        message: 'Profile does not meet minimum completeness requirements.',
        fields: missingFields,
      }
    }

    // Wrap the reference generation and status update in a transaction so
    // concurrent submissions cannot produce duplicate references.
    const updatedProfile = await prisma.$transaction(async (tx) => {
      // Generate a reference only if one does not already exist
      let applicationReference = profile.applicationReference
      if (!applicationReference) {
        applicationReference = await generateApplicationReference(tx)
      }

      await assignSlug(tx, profile)

      return tx.tutorProfile.update({
        where: { userId },
        data: {
          profileStatus: 'PENDING_REVIEW',
          applicationReference,
          submittedAt: new Date(),
        },
        include: {
          subjects: {
            include: {
              subject: true,
            },
          },
        },
      })
    })

    void notifyAdmins({
      type: 'TUTOR_APPLICATION',
      title: 'New tutor application',
      body: `Reference ${updatedProfile.applicationReference} is ready to review.`,
      link: `/admin/tutors/${updatedProfile.id}`,
    })
    void notifyUser(userId, {
      type: 'APPLICATION_RECEIVED',
      title: 'We received your tutor application',
      body: `Your reference is ${updatedProfile.applicationReference}. We will tell you when it has been reviewed.`,
      link: '/tutor/application-status',
    })

    return {
      success: true,
      data: {
        id: updatedProfile.id,
        profileStatus: updatedProfile.profileStatus,
        applicationReference: updatedProfile.applicationReference,
        updatedAt: updatedProfile.updatedAt,
      },
    }
  } catch (error) {
    console.error('Error submitting tutor profile:', error)
    return {
      success: false,
      code: 'INTERNAL_ERROR',
      message: 'Failed to submit tutor profile.',
    }
  }
}
