import { ApiError, postJson } from '@/lib/api'

import type { WizardRequestPayload } from './tutorRequest.schema'

export interface TutorRequestResult {
  id: string
}

const TUTOR_REQUESTS_PATH = '/api/tutor-requests'

/**
 * Submits a tutor request to the real API.
 *
 * The payload uses the field names the wizard validates, so the backend can map
 * them straight onto its own columns. Only the new id comes back — the stored
 * record contains personal contact details and is never returned to the browser.
 */
export async function submitTutorRequest(
  payload: WizardRequestPayload,
): Promise<TutorRequestResult> {
  try {
    return await postJson<TutorRequestResult>(TUTOR_REQUESTS_PATH, payload)
  } catch (error) {
    if (!(error instanceof ApiError)) throw error

    // Rejected fields name the step that has to be looked at again, and a rate
    // limit says when to come back: both are worth reading, unlike the generic
    // message that goes with them.
    const fields = error.fields
    const detail = fields
      ?.map((field) => field.message)
      .filter((message): message is string => Boolean(message))
      .join(' ')

    if (error.status === 429) throw new ApiError(detail || error.message, 429, error.code, fields)
    if (error.status === 400 && detail) {
      throw new ApiError(detail, error.status, error.code, fields)
    }

    // Everything else — a network failure, a 500, an unparseable body — gets one
    // message the visitor can act on. The original is kept for local debugging.
    throw new ApiError(
      "We couldn't submit your request right now. Your answers are still here — please try again.",
      error.status,
      error.code,
      fields,
    )
  }
}