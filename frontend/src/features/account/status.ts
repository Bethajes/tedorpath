import type { PillTone } from '@/components/common'

/** The request workflow, as a client reads it. Mirrors REQUEST_STATUSES on the server. */
export const REQUEST_STATUS: Record<string, { label: string; tone: PillTone; detail: string }> = {
  PENDING: { label: 'Received', tone: 'blue', detail: 'We have your request and will review it.' },
  REVIEWING: { label: 'In review', tone: 'amber', detail: 'Our team is reviewing your request.' },
  MATCHING: { label: 'Finding a tutor', tone: 'amber', detail: 'We are looking for the right tutor.' },
  TUTOR_ASSIGNED: { label: 'Waiting for tutor', tone: 'amber', detail: 'We asked a tutor and are waiting for their answer.' },
  ACCEPTED: { label: 'Tutor confirmed', tone: 'green', detail: 'Your tutor accepted and will contact you.' },
  IN_PROGRESS: { label: 'Lessons under way', tone: 'green', detail: 'Your lessons have started.' },
  COMPLETED: { label: 'Completed', tone: 'neutral', detail: 'This tutoring is finished.' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral', detail: 'This request was cancelled.' },
}

export const ASSIGNMENT_STATUS: Record<string, { label: string; tone: PillTone }> = {
  OFFERED: { label: 'Needs your answer', tone: 'amber' },
  ACCEPTED: { label: 'Accepted', tone: 'green' },
  IN_PROGRESS: { label: 'Lessons under way', tone: 'green' },
  COMPLETED: { label: 'Completed', tone: 'neutral' },
  DECLINED: { label: 'Declined', tone: 'neutral' },
  WITHDRAWN: { label: 'No longer active', tone: 'neutral' },
}

export const PAYOUT_STATUS: Record<string, { label: string; tone: PillTone }> = {
  PENDING: { label: 'Waiting', tone: 'amber' },
  PAID: { label: 'Paid', tone: 'green' },
  REJECTED: { label: 'Refused', tone: 'red' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
}
