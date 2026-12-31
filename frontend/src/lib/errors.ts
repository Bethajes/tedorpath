import { ApiError } from './api'

/** The API's own message when there is one: it is written for people. */
export function describeError(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
}
