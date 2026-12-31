import { cn } from '@/lib/cn'

import { STATUS_LABELS, type AdminStatus } from '../types'

/**
 * Status badge.
 *
 * The status name is always rendered as text, so meaning never depends on
 * colour alone. Each state also differs in border and background treatment.
 */
const STATUS_STYLES: Record<AdminStatus, { label: string; className: string }> = {
  PENDING: {
    label: STATUS_LABELS.PENDING,
    className: 'border-blue-200 bg-blue-50 text-blue-800',
  },
  REVIEWING: {
    label: STATUS_LABELS.REVIEWING,
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  MATCHING: {
    label: STATUS_LABELS.MATCHING,
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  TUTOR_ASSIGNED: {
    label: STATUS_LABELS.TUTOR_ASSIGNED,
    className: 'border-orange-200 bg-orange-50 text-orange-900',
  },
  ACCEPTED: {
    label: STATUS_LABELS.ACCEPTED,
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  IN_PROGRESS: {
    label: STATUS_LABELS.IN_PROGRESS,
    className: 'border-violet-200 bg-violet-50 text-violet-800',
  },
  COMPLETED: {
    label: STATUS_LABELS.COMPLETED,
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  CANCELLED: {
    label: STATUS_LABELS.CANCELLED,
    className: 'border-slate-300 bg-slate-100 text-slate-700',
  },
}

export function StatusBadge({ status, className }: { status: AdminStatus; className?: string }) {
  const style = STATUS_STYLES[status]
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide whitespace-nowrap',
        style.className,
        className,
      )}
    >
      {style.label}
    </span>
  )
}

export { STATUS_STYLES }
