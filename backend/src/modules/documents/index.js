import { Router } from 'express'
import { z } from 'zod'

import { audit } from '../../lib/audit.js'
import { sniffFileType } from '../../lib/fileTypes.js'
import { HttpError, conflict, handle, notFound, parse } from '../../lib/http.js'
import { notifyUser } from '../../lib/notify.js'
import { prisma } from '../../lib/prisma.js'
import { optionalText, uuid } from '../../lib/schemas.js'
import { openFile, putFile, removeFile } from '../../lib/storage.js'
import { singleFile } from '../../lib/upload.js'
import { requireAdmin } from '../../middleware/adminAuth.js'
import { uploadLimiter } from '../../middleware/security.js'
import { requireAuth } from '../auth/middleware.js'

/**
 * Private tutor documents.
 *
 * A document has no URL of its own. The owner and administrators stream it
 * through these endpoints, and every administrator access is audited.
 */
export const DOCUMENT_KINDS = ['ACADEMIC_RECORD', 'TRANSCRIPT', 'CERTIFICATE', 'IDENTIFICATION', 'OTHER']
const MAX_BYTES = 10 * 1024 * 1024
const MAX_DOCUMENTS = 15

export const DOCUMENT_SELECT = {
  id: true,
  kind: true,
  status: true,
  originalName: true,
  mimeType: true,
  sizeBytes: true,
  reviewNote: true,
  reviewedAt: true,
  createdAt: true,
}

/** Keeps a display name, minus anything that could act as a path or a header. */
function cleanName(name) {
  // multer hands filenames over as latin1; browsers send UTF-8.
  const decoded = Buffer.from(name ?? '', 'latin1').toString('utf8')
  return decoded.replace(/[\p{Cc}"\\/]+/gu, '_').trim().slice(-200) || 'document'
}

async function stream(res, document) {
  let file
  try {
    file = await openFile('private', document.storageKey)
  } catch {
    throw notFound('File')
  }
  res.set({
    'Content-Type': document.mimeType,
    'Content-Length': String(document.sizeBytes),
    'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(document.originalName)}`,
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Cache-Control': 'private, no-store',
  })
  await new Promise((resolve, reject) => {
    file.on('error', reject)
    res.on('close', resolve)
    file.pipe(res)
  })
}

// --- The tutor's own documents: /api/tutor-profile/documents ----------------

export const documentsRouter = Router()

async function ownProfileId(userId) {
  const profile = await prisma.tutorProfile.findUnique({ where: { userId }, select: { id: true } })
  if (!profile) throw notFound('Tutor profile')
  return profile.id
}

async function ownDocument(req) {
  const id = parse(uuid, req.params.id)
  const document = await prisma.tutorDocument.findFirst({
    where: { id, tutorProfile: { userId: req.user.id } },
  })
  if (!document) throw notFound('Document')
  return document
}

documentsRouter.use('/documents', requireAuth)

documentsRouter.get(
  '/documents',
  handle(async (req) =>
    prisma.tutorDocument.findMany({
      where: { tutorProfile: { userId: req.user.id } },
      select: DOCUMENT_SELECT,
      orderBy: { createdAt: 'desc' },
    }),
  ),
)

documentsRouter.post(
  '/documents',
  uploadLimiter,
  singleFile('document', MAX_BYTES),
  handle(async (req) => {
    const { kind } = parse(z.object({ kind: z.enum(DOCUMENT_KINDS) }), req.body)
    const tutorProfileId = await ownProfileId(req.user.id)
    if ((await prisma.tutorDocument.count({ where: { tutorProfileId } })) >= MAX_DOCUMENTS) {
      throw conflict('TOO_MANY_DOCUMENTS', `You can keep up to ${MAX_DOCUMENTS} documents. Remove one first.`)
    }
    const type = sniffFileType(req.file.buffer)
    if (!type || !['application/pdf', 'image/jpeg', 'image/png'].includes(type.mime)) {
      throw new HttpError(415, 'UNSUPPORTED_FILE', 'Choose a PDF, JPEG or PNG file.')
    }
    const storageKey = await putFile('private', req.file.buffer, type.ext)
    try {
      return await prisma.tutorDocument.create({
        data: {
          tutorProfileId,
          kind,
          storageKey,
          originalName: cleanName(req.file.originalname),
          mimeType: type.mime,
          sizeBytes: req.file.size,
        },
        select: DOCUMENT_SELECT,
      })
    } catch (error) {
      await removeFile('private', storageKey)
      throw error
    }
  }, 201),
)

documentsRouter.get(
  '/documents/:id/file',
  handle(async (req, res) => stream(res, await ownDocument(req))),
)

documentsRouter.delete(
  '/documents/:id',
  handle(async (req) => {
    const document = await ownDocument(req)
    // An accepted document is the evidence behind a verification decision.
    if (document.status === 'ACCEPTED') {
      throw conflict('DOCUMENT_ACCEPTED', 'This document has been accepted and can no longer be removed.')
    }
    await prisma.tutorDocument.delete({ where: { id: document.id } })
    await removeFile('private', document.storageKey)
    return { deleted: true }
  }),
)

// --- Review: /api/admin/documents --------------------------------------------

export const adminDocumentsRouter = Router()

adminDocumentsRouter.use('/documents', requireAdmin)

async function anyDocument(req) {
  const document = await prisma.tutorDocument.findUnique({
    where: { id: parse(uuid, req.params.id) },
    include: { tutorProfile: { select: { userId: true } } },
  })
  if (!document) throw notFound('Document')
  return document
}

adminDocumentsRouter.get(
  '/documents/:id/file',
  handle(async (req, res) => {
    const document = await anyDocument(req)
    await audit(req, 'DOCUMENT_VIEWED', 'TutorDocument', document.id, {
      tutorProfileId: document.tutorProfileId,
      kind: document.kind,
    })
    await stream(res, document)
  }),
)

adminDocumentsRouter.patch(
  '/documents/:id',
  handle(async (req) => {
    const body = parse(
      z
        .object({ status: z.enum(['ACCEPTED', 'REJECTED']), reviewNote: optionalText(500) })
        .strict()
        .refine((value) => value.status !== 'REJECTED' || value.reviewNote, {
          path: ['reviewNote'],
          message: 'Tell the tutor what is wrong with this document.',
        }),
      req.body,
    )
    const document = await anyDocument(req)
    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.tutorDocument.update({
        where: { id: document.id },
        data: { ...body, reviewNote: body.reviewNote ?? null, reviewedById: req.user.id, reviewedAt: new Date() },
        select: DOCUMENT_SELECT,
      })
      await audit(req, `DOCUMENT_${body.status}`, 'TutorDocument', document.id, { from: document.status }, tx)
      return row
    })
    if (body.status === 'REJECTED') {
      void notifyUser(document.tutorProfile.userId, {
        type: 'DOCUMENT_REJECTED',
        title: 'One of your documents needs attention',
        body: 'Please open your application to see what is needed.',
        link: '/tutor/application-status',
      })
    }
    return updated
  }),
)
