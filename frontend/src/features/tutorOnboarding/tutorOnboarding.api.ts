/**
 * API wrappers for the tutor onboarding flow.
 *
 * Wraps:
 *  - POST   /api/tutor-profile        create a new draft profile
 *  - PATCH  /api/tutor-profile        update own draft profile
 *  - GET    /api/tutor-profile/me     load own profile (draft-inclusive)
 *  - POST   /api/tutor-profile/submit submit profile for review
 *
 * Requirements: 6.1, 6.2, 6.3, 6.5, 6.6, 6.7, 11.3, 11.4
 */

import { getJson, patchJson, postJson, postFile, deleteJson } from '@/lib/api'
import type { MyTutorProfile, OnboardingFormData } from './tutorOnboarding.types'

const PROFILE_PATH = '/api/tutor-profile'

/**
 * Converts the form's flat data into the shape the API expects.
 *
 * The market rates are submitted as numbers (or null when the field is blank).
 * `languages` is split on commas so the user can type "English, French".
 */
function toApiPayload(data: Partial<OnboardingFormData>): Record<string, unknown> {
  const payload: Record<string, unknown> = {}

  if (data.displayName !== undefined) payload.displayName = data.displayName
  if (data.headline !== undefined) payload.headline = data.headline
  if (data.bio !== undefined) payload.bio = data.bio
  if (data.location !== undefined) payload.location = data.location || null
  if (data.profilePhotoUrl !== undefined) payload.profilePhotoUrl = data.profilePhotoUrl || null
  if (data.teachingMode !== undefined && data.teachingMode !== '') {
    payload.teachingMode = data.teachingMode
  }
  if (data.studentLevels !== undefined) payload.studentLevels = data.studentLevels
  if (data.subjectIds !== undefined) payload.subjectIds = data.subjectIds
  if (data.experience !== undefined) payload.experience = data.experience || null
  if (data.education !== undefined) payload.education = data.education || null
  if (data.availability !== undefined) payload.availability = data.availability || null

  for (const key of [
    'countryCode',
    'city',
    'contactPhone',
    'qualificationLevel',
    'gender',
    'institution',
    'fieldOfStudy',
    'department',
    'grade8Result',
    'grade12Result',
    'entranceExamResult',
  ] as const) {
    if (data[key] !== undefined) payload[key] = data[key] || null
  }
  if (data.availableDays !== undefined) payload.availableDays = data.availableDays
  if (data.availableTimes !== undefined) payload.availableTimes = data.availableTimes
  if (data.experienceYears !== undefined) {
    payload.experienceYears = data.experienceYears === '' ? null : Number(data.experienceYears)
  }

  /*
   * Every market on the form is sent, as a map keyed by market code. A blank field
   * is sent as null rather than left out, so clearing a price takes it down.
   */
  if (data.rates !== undefined) {
    const rates: Record<string, number | null> = {}
    for (const [marketCode, value] of Object.entries(data.rates)) {
      const parsed = parseFloat(value.trim())
      rates[marketCode] = isNaN(parsed) ? null : parsed
    }
    payload.rates = rates
  }

  if (data.languages !== undefined) {
    const langs = data.languages
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean)
    payload.languages = langs.length > 0 ? langs : ['English']
  }

  return payload
}

/**
 * Create a new draft TutorProfile. Returns 409 if one already exists.
 * Requirement 6.1
 */
export function createTutorProfile(data: Partial<OnboardingFormData>): Promise<MyTutorProfile> {
  return postJson<MyTutorProfile>(PROFILE_PATH, toApiPayload(data))
}

/**
 * Partially update the authenticated user's TutorProfile.
 * Requirement 6.3
 */
export function updateTutorProfile(data: Partial<OnboardingFormData>): Promise<MyTutorProfile> {
  return patchJson<MyTutorProfile>(PROFILE_PATH, toApiPayload(data))
}

/**
 * Load the authenticated user's own TutorProfile, including DRAFT fields.
 * Returns null via ApiError NOT_FOUND when no profile exists yet.
 * Requirement 6.5
 */
export function getMyTutorProfile(): Promise<MyTutorProfile> {
  return getJson<MyTutorProfile>(`${PROFILE_PATH}/me`)
}

/**
 * Create the DRAFT profile a first-time applicant does not have yet.
 *
 * The photo picker on step 1 uploads straight away, and the upload endpoint
 * writes the photo onto an existing profile — so without a profile there is
 * nothing to attach it to and the upload fails with "Start your tutor profile
 * before adding a photo." Creating the DRAFT during the load phase, while the
 * page already shows a loading state, means the photo always has somewhere to
 * go.
 *
 * These three fields are placeholders the applicant overwrites on step 1; they
 * exist only to satisfy the non-null columns, and are replaced on the first
 * Next. `bio` is deliberately explicit rather than empty so the applicant never
 * sees a blank-looking preview of their own profile.
 * Requirements: 17.1, 17.2
 */
export function createStarterProfile(displayName: string): Promise<MyTutorProfile> {
  return postJson<MyTutorProfile>(PROFILE_PATH, {
    displayName: displayName.trim() || 'Tutor',
    headline: 'Tutor',
    bio: 'Profile in progress.',
  })
}

/**
 * Submit the authenticated user's profile for admin review.
 * Returns 422 with missing field list when completeness requirements are not met.
 * Requirement 6.6, 6.7
 */
export function submitTutorProfile(): Promise<MyTutorProfile> {
  return postJson<MyTutorProfile>(`${PROFILE_PATH}/submit`, {})
}

/** The server's answer to a photo upload. */
export interface PhotoUploadResult {
  /** Path of the stored photo, to be saved on the profile. */
  profilePhotoUrl: string
  type: string
  bytes: number
}

/**
 * Upload a profile photo from the user's device and record it on the profile.
 *
 * The file is sent as multipart rather than as a data URL: a base64 payload
 * would inflate the image by a third and has to fit in a JSON column, whereas
 * the server stores the bytes once and returns a path.
 *
 * Rejects with an `ApiError` carrying the server's reason, which is what the
 * picker shows the user.
 */
export function uploadProfilePhoto(file: File): Promise<PhotoUploadResult> {
  return postFile<PhotoUploadResult>(`${PROFILE_PATH}/photo`, file, 'photo')
}

/** Remove the current profile photo. */
export function deleteProfilePhoto(): Promise<{ profilePhotoUrl: null }> {
  return deleteJson<{ profilePhotoUrl: null }>(`${PROFILE_PATH}/photo`)
}

export interface TutorDocument {
  id: string
  kind: string
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  originalName: string
  sizeBytes: number
  reviewNote: string | null
  createdAt: string
}

export const listDocuments = () => getJson<TutorDocument[]>(`${PROFILE_PATH}/documents`)
export const deleteDocument = (id: string) => deleteJson<{ deleted: boolean }>(`${PROFILE_PATH}/documents/${id}`)
