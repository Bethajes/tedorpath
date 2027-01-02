import { cn } from '@/lib/cn'

/** Shown only when our team has checked the tutor's documents. */
export function VerifiedBadge({ className }: { className?: string }) {
  return (
    <span
      title="Our team has checked this tutor's documents"
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-brand-800 ring-1 ring-brand-200 ring-inset',
        className,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 8.5 6.5 12 13 4.5" />
      </svg>
      Tedor Verified
    </span>
  )
}
