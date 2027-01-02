import { Router } from 'express'

import { HttpError, handle, notFound } from '../../lib/http.js'
import { prisma } from '../../lib/prisma.js'
import { sniffFileType } from '../../lib/fileTypes.js'
import { putFile, removeFile } from '../../lib/storage.js'
import { singleFile } from '../../lib/upload.js'
import { uploadLimiter } from '../../middleware/security.js'
import { requireAuth } from '../auth/middleware.js'

/**
 * Tutor profile photos: POST and DELETE /api/tutor-profile/photo.
 *
 * Photos are public, so they live apart from tutor documents.
 */
export const uploadsRouter = Router()

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const PREFIX = '/api/uploads/'

/** Deletes a photo we stored. Externally hosted URLs are left alone. */
async function discard(url) {
  if (!url?.startsWith(PREFIX)) return
  await removeFile('public', url.slice(PREFIX.length)).catch((error) =>
    console.error('[uploads] could not remove an old photo:', error?.code ?? error.message),
  )
}

async function ownProfile(userId) {
  const profile = await prisma.tutorProfile.findUnique({
    where: { userId },
    select: { id: true, profilePhotoUrl: true },
  })
  if (!profile) throw notFound('Tutor profile')
  return profile
}

uploadsRouter.post(
  '/photo',
  uploadLimiter,
  requireAuth,
  singleFile('photo', MAX_PHOTO_BYTES),
  handle(async (req) => {
    const profile = await ownProfile(req.user.id)
    const type = sniffFileType(req.file.buffer)
    if (!type?.mime.startsWith('image/')) {
      throw new HttpError(415, 'UNSUPPORTED_FILE', 'Choose a JPEG, PNG, WebP or GIF image.')
    }
    const key = await putFile('public', req.file.buffer, type.ext)
    const profilePhotoUrl = PREFIX + key
    await prisma.tutorProfile.update({ where: { id: profile.id }, data: { profilePhotoUrl } })
    await discard(profile.profilePhotoUrl)
    return { profilePhotoUrl, type: type.mime, bytes: req.file.size }
  }, 201),
)

uploadsRouter.delete(
  '/photo',
  requireAuth,
  handle(async (req) => {
    const profile = await ownProfile(req.user.id)
    await prisma.tutorProfile.update({ where: { id: profile.id }, data: { profilePhotoUrl: null } })
    await discard(profile.profilePhotoUrl)
    return { profilePhotoUrl: null }
  }),
)
