import { Router } from 'express'

import { z } from 'zod'

import { handle, notFound, parse } from '../../lib/http.js'
import { optionalText, searchText, uuid } from '../../lib/schemas.js'
import { requireAdmin } from '../../middleware/adminAuth.js'

import {
  getRequest,
  getStats,
  listRequests,
  patchRequest,
  removeRequest,
} from './controller.js'
import { assignTutor, suggestTutors } from './service.js'

/**
 * Admin routes. Every route sits behind `requireAdmin`, so the whole surface
 * is closed by default and the guard cannot be forgotten on a new endpoint.
 */
export const adminRequestsRouter = Router()

adminRequestsRouter.use(requireAdmin)

adminRequestsRouter.get('/stats', getStats)
adminRequestsRouter.get('/tutor-requests', listRequests)
adminRequestsRouter.get('/tutor-requests/:id', getRequest)
adminRequestsRouter.patch('/tutor-requests/:id', patchRequest)
adminRequestsRouter.get(
  '/tutor-requests/:id/suggested-tutors',
  handle(async (req) => {
    const tutors = await suggestTutors(parse(uuid, req.params.id), parse(searchText, req.query.q ?? ''))
    if (!tutors) throw notFound('Tutor request')
    return tutors
  }),
)
adminRequestsRouter.post(
  '/tutor-requests/:id/assignments',
  handle(
    (req) =>
      assignTutor(
        parse(uuid, req.params.id),
        parse(z.object({ tutorProfileId: uuid, message: optionalText(1000) }).strict(), req.body),
        req,
      ),
    201,
  ),
)
adminRequestsRouter.delete('/tutor-requests/:id', removeRequest)
