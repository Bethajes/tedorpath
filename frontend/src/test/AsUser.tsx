import type { ReactNode } from 'react'

import { AuthContext } from '@/features/auth/authContext'
import type { AuthUser } from '@/features/auth/auth.types'

const unused = () => Promise.reject(new Error('Not available in this test.'))

export const ADMIN_USER: AuthUser = {
  id: 'admin-1',
  name: 'Hana Admin',
  email: 'hana@example.com',
  role: 'ADMIN',
  image: null,
  createdAt: '2026-01-01T00:00:00.000Z',
}

/** Renders as somebody signed in, or as a visitor, without asking the API who they are. */
export function AsUser({ user = null, children }: { user?: AuthUser | null; children: ReactNode }) {
  return (
    <AuthContext.Provider
      value={{
        status: user ? 'authenticated' : 'anonymous',
        user,
        providers: [],
        signIn: unused,
        signUp: unused,
        signOut: () => Promise.resolve(),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
