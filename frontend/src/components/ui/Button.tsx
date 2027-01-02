import { forwardRef, type ButtonHTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

/**
 * `primary` is the site's action colour and `brand` is its identity colour, and
 * the difference is not cosmetic: an orange button is the thing a screen exists
 * to do, while a blue one is chrome. They were one variant until the homepage,
 * the navbar and the forms disagreed about which colour a primary action was,
 * which is the kind of thing nobody notices until two screens sit side by side.
 *
 * Prefer `.tt-cta` / `.tt-cta--primary` for links and for anything sitting on the
 * navy surfaces — those carry the shared size, radius, lift and glow. This
 * component is for the smaller controls inside forms and panels.
 */
export type ButtonVariant = 'primary' | 'accent' | 'brand' | 'secondary' | 'outline' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-accent-500 text-white shadow-sm hover:bg-accent-600 hover:shadow',
  accent: 'bg-accent-500 text-white shadow-sm hover:bg-accent-600 hover:shadow',
  brand: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700 hover:shadow',
  secondary: 'bg-ink-100 text-ink-900 hover:bg-ink-200',
  outline: 'border border-ink-200 bg-white text-ink-800 hover:border-ink-300 hover:bg-brand-50',
  ghost: 'text-brand-700 hover:bg-brand-50',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-[0.95rem]',
  lg: 'px-5 py-3 text-base',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    className,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium',
        'transition-[background-color,border-color,box-shadow,color] duration-150',
        'disabled:cursor-not-allowed disabled:opacity-60',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    />
  )
})
