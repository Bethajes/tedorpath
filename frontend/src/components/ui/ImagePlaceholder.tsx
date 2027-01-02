import { useState } from 'react'

import { cn } from '@/lib/cn'

export interface ImagePlaceholderProps {
  src?: string
  alt?: string
  label: string
  description?: string
  aspectRatio?: string
  objectPosition?: string
  className?: string
}

export function ImagePlaceholder({
  src,
  alt,
  label,
  description,
  aspectRatio = '4 / 5',
  objectPosition = 'center',
  className,
}: ImagePlaceholderProps) {
  const [failed, setFailed] = useState(false)
  const showImage = Boolean(src) && !failed

  return (
    <div
      className={cn(
        'relative w-full overflow-hidden rounded-xl border border-ink-200 bg-ink-50',
        className,
      )}
      style={{ aspectRatio }}
    >
      {showImage ? (
        <img
          src={src}
          alt={alt ?? label}
          className="h-full w-full object-cover"
          style={{ objectPosition }}
          onError={() => setFailed(true)}
          loading="lazy"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-ink-200 bg-white text-ink-400"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-5-5L5 21" />
            </svg>
          </span>
          <p className="text-sm font-semibold text-ink-700">{label}</p>
          {description ? (
            <p className="max-w-xs text-xs leading-relaxed text-ink-500">{description}</p>
          ) : null}
        </div>
      )}
    </div>
  )
}
