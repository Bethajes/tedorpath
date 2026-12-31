import { prisma } from './prisma.js'

/**
 * Records a sensitive action.
 *
 * Pass the transaction client when the action itself is transactional, so the
 * change and its record are committed together or not at all.
 */
export function audit(req, action, entityType, entityId, metadata, db = prisma) {
  return db.auditLog.create({
    data: {
      actorId: req?.user?.id ?? null,
      actorEmail: req?.user?.email ?? null,
      action,
      entityType,
      entityId: entityId ?? null,
      metadata: metadata ?? undefined,
      ip: req?.ip ?? null,
    },
  })
}
