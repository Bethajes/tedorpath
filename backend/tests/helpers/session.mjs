import { prisma } from '../../src/lib/prisma.js'
import { createSession } from '../../src/modules/auth/service.js'

/** A signed-in user of any kind, without going through the sign-up form. */
export async function signedInUser(overrides = {}) {
  const id = crypto.randomUUID()
  const user = await prisma.user.create({
    data: { email: `test-${id}@test.local`, name: 'Test User', emailVerifiedAt: new Date(), ...overrides },
  })
  const { token } = await createSession(user.id)
  return { user, cookie: `tedor_session=${token}` }
}

export const signedInAdmin = () => signedInUser({ role: 'ADMIN', name: 'Test Admin' })
