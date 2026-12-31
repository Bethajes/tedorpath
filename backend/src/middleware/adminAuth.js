import { sendError } from '../lib/http.js'
import { requireAuth } from '../modules/auth/middleware.js'

/**
 * Guard for the admin API: a signed-in, active user whose role is ADMIN.
 *
 * This replaced a single shared token. Because every admin is now a person,
 * their actions can be attributed in the audit log and one person's access can
 * be removed without changing everybody else's.
 *
 * Admins are created with `npm run admin:create` or promoted by another admin.
 */
export async function requireAdmin(req, res, next) {
  // Several routers share the /api/admin prefix; one check per request is enough.
  if (req.isAdmin) return next()
  await requireAuth(req, res, () => {
    if (req.user.role !== 'ADMIN') {
      sendError(res, 403, 'FORBIDDEN', 'You do not have access to this area.')
      return
    }
    // Admin responses carry personal data and must not sit in any cache.
    res.set('Cache-Control', 'no-store')
    req.isAdmin = true
    next()
  })
}
