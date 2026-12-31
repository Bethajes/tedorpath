import { Router } from 'express'

import { prisma } from '../lib/prisma.js'

export const healthRouter = Router()

/** Is the process up? For restarts. */
healthRouter.get('/', (_req, res) => {
  res.json({ success: true, data: { status: 'ok' } })
})

/** Can it do its job? For load balancers and uptime monitors. */
healthRouter.get('/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.json({ success: true, data: { status: 'ready' } })
  } catch {
    res.status(503).json({ success: false, error: { code: 'NOT_READY', message: 'The database is unavailable.' } })
  }
})
