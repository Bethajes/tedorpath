import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Alert, Button, Field, Input, Select, Textarea, type InputProps } from '@/components/ui'
import { cn } from '@/lib/cn'

/** Loading, failure and empty states, in one place so every screen has all three. */
export function LoadState({
  loading,
  error,
  onRetry,
  empty,
  children,
}: {
  loading: boolean
  error: string | null
  onRetry: () => void
  /** Shown instead of the children when there is nothing to list. */
  empty?: ReactNode
  children: ReactNode
}) {
  if (loading) {
    return (
      <p role="status" className="py-10 text-center text-sm text-ink-500">
        Loading…
      </p>
    )
  }
  if (error) {
    return (
      <Alert tone="error">
        <p>{error}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      </Alert>
    )
  }
  return <>{empty || children}</>
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-ink-300 bg-white px-5 py-10 text-center">
      <p className="font-semibold text-ink-900">{title}</p>
      {children ? <p className="mx-auto mt-1.5 max-w-md text-[0.95rem] text-ink-600">{children}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function Pager({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-3">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span className="text-sm text-ink-600" aria-live="polite">
        Page {page} of {totalPages}
      </span>
      <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  )
}

export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  if (items.length < 2) return null
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-ink-500">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, index) => (
          <li key={item.path} className="flex items-center gap-2">
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            {index === items.length - 1 ? (
              <span aria-current="page" className="text-ink-700">
                {item.name}
              </span>
            ) : (
              <Link to={item.path} className="underline-offset-2 hover:text-brand-700 hover:underline">
                {item.name}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export type PillTone = 'neutral' | 'blue' | 'amber' | 'green' | 'red'

const PILL: Record<PillTone, string> = {
  neutral: 'border-ink-200 bg-ink-50 text-ink-700',
  blue: 'border-brand-200 bg-brand-50 text-brand-800',
  amber: 'border-amber-200 bg-amber-50 text-amber-900',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  red: 'border-red-200 bg-red-50 text-red-800',
}

export function Pill({ tone = 'neutral', children }: { tone?: PillTone; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', PILL[tone])}>
      {children}
    </span>
  )
}

/** Styled like Button, for links that look like one. */
export function ButtonLink({
  to,
  variant = 'primary',
  className,
  children,
}: {
  to: string
  variant?: 'primary' | 'outline' | 'accent'
  className?: string
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex items-center justify-center rounded-lg px-5 py-3 text-[0.95rem] font-medium transition-colors',
        variant === 'primary' && 'bg-brand-600 text-white hover:bg-brand-700',
        variant === 'accent' && 'bg-accent-500 text-ink-950 hover:bg-accent-400',
        variant === 'outline' && 'border border-ink-200 bg-white text-ink-800 hover:bg-ink-50',
        className,
      )}
    >
      {children}
    </Link>
  )
}

interface FormInputProps extends Omit<InputProps, 'id' | 'onChange' | 'value'> {
  name: string
  label: string
  value: string
  onValue: (value: string) => void
  errors: Record<string, string>
  hint?: string
  /** Renders a menu instead of a text box. */
  options?: readonly (readonly [string, string])[]
  /** Renders a multi-line box with this many rows. */
  rows?: number
}

/** Label, control and server error for one value. */
export function FormInput({ name, label, value, onValue, errors, hint, options, rows, required, maxLength, ...rest }: FormInputProps) {
  const error = errors[name]
  return (
    <Field id={name} label={label} required={required} hint={hint} error={error}>
      {(field) => {
        const common = { ...field, name, value, required, invalid: Boolean(error) }
        if (options) {
          return (
            <Select {...common} onChange={(e) => onValue(e.target.value)}>
              {options.map(([key, text]) => (
                <option key={key} value={key}>
                  {text}
                </option>
              ))}
            </Select>
          )
        }
        if (rows) return <Textarea {...common} rows={rows} maxLength={maxLength} onChange={(e) => onValue(e.target.value)} />
        return <Input {...rest} {...common} maxLength={maxLength} onChange={(e) => onValue(e.target.value)} />
      }}
    </Field>
  )
}

/** Paragraphs separated by blank lines; lines starting with "## " are headings. */
export function Prose({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-4 text-[1.05rem] leading-relaxed text-ink-700', className)}>
      {text
        .split(/\n{2,}/)
        .filter((part) => part.trim())
        .map((part, index) =>
          part.startsWith('## ') ? (
            <h2 key={index} className="mt-4 text-2xl font-bold">
              {part.slice(3)}
            </h2>
          ) : (
            <p key={index} className="whitespace-pre-line">
              {part}
            </p>
          ),
        )}
    </div>
  )
}
