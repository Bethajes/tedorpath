import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'

import { useAuth } from './useAuth'

/**
 * Gate for pages that need an account.
 *
 * Convenience, not security: the API rejects any request without a valid
 * session regardless of what the browser renders. Its job is to avoid showing a
 * signed-out visitor a page that could only fail, and to send them back to
 * where they were afterwards.
 *
 * `admin` additionally requires an administrator.
 */
export function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { status, user } = useAuth()
  const location = useLocation()

  // Wait for the answer before deciding: bouncing to /login while /api/auth/me
  // is still in flight would sign out perfectly good sessions on every reload.
  if (status === 'unknown') {
    return (
      <p role="status" className="p-10 text-center text-sm text-ink-500">
        Checking your session…
      </p>
    )
  }

  if (status === 'anonymous') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  if (admin && user?.role !== 'ADMIN') {
    return (
      <div role="alert" className="mx-auto max-w-md px-5 py-20 text-center">
        <h1 className="text-2xl font-bold">This area is for administrators</h1>
        <p className="mt-3 text-ink-600">You are signed in as {user?.email}, which does not have access.</p>
        <Link to="/" className="mt-6 inline-block font-medium text-brand-700 underline">
          Go to the homepage
        </Link>
      </div>
    )
  }

  return <>{children}</>
}
