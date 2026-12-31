import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import { usePublicPage } from '@/lib/usePublicPage'

const PRIVATE = /^\/(admin|dashboard|tutor|account|notifications|login|register|forgot-password|reset-password|verify-email)(\/|$)/

const PRIVATE_TITLES: [RegExp, string][] = [
  [/^\/admin/, 'Admin'],
  [/^\/dashboard/, 'Your requests'],
  [/^\/tutor\/assignments/, 'Your assignments'],
  [/^\/tutor\/earnings/, 'Your earnings'],
  [/^\/tutor/, 'Your tutor application'],
  [/^\/notifications/, 'Notifications'],
  [/^\/account/, 'Account settings'],
  [/^\/login/, 'Sign in'],
  [/^\/register/, 'Create an account'],
  [/^\/(forgot|reset)-password/, 'Reset your password'],
  [/^\/verify-email/, 'Confirm your email'],
]

function setTag(selector: string, create: () => HTMLElement, attribute: string, value: string | null) {
  const existing = document.head.querySelector(selector)
  if (value === null) return existing?.remove()
  const element = existing ?? document.head.appendChild(create())
  element.setAttribute(attribute, value)
}

function make(tag: string, attribute: string, value: string) {
  return () => {
    const element = document.createElement(tag)
    element.setAttribute(attribute, value)
    return element
  }
}

/**
 * Keeps the page title and search metadata right while moving between pages.
 *
 * The first page arrives from the server with its metadata already in place;
 * this applies the same values, from the same source, to every page after it.
 */
export function RootLayout() {
  const { pathname } = useLocation()
  const isPrivate = PRIVATE.test(pathname)
  const { page } = usePublicPage(isPrivate ? null : pathname)

  useEffect(() => {
    // Structured data describes the page it was served with and no other.
    return () => document.head.querySelector('script[type="application/ld+json"]')?.remove()
  }, [pathname])

  useEffect(() => {
    if (isPrivate) {
      const name = PRIVATE_TITLES.find(([pattern]) => pattern.test(pathname))?.[1]
      document.title = name ? `${name} | Tedor Tutors` : 'Tedor Tutors'
      setTag('meta[name="robots"]', make('meta', 'name', 'robots'), 'content', 'noindex')
      setTag('link[rel="canonical"]', make('link', 'rel', 'canonical'), 'href', null)
      return
    }
    if (!page || page.redirect) return
    document.title = page.title
    setTag('meta[name="description"]', make('meta', 'name', 'description'), 'content', page.description)
    setTag('meta[name="robots"]', make('meta', 'name', 'robots'), 'content', page.index ? 'index, follow' : 'noindex, follow')
    setTag(
      'link[rel="canonical"]',
      make('link', 'rel', 'canonical'),
      'href',
      page.status === 200 ? window.location.origin + pathname : null,
    )
  }, [isPrivate, page, pathname])

  return <Outlet />
}
