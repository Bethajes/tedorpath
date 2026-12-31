import http from 'node:http'
import path from 'node:path'
import { Readable } from 'node:stream'

import { seedBaseData } from '../../prisma/base-data.js'
import { createApp } from '../../src/app.js'
import { env } from '../../src/config/env.js'

import { applyMigrations } from './migrate.js'

/**
 * Runs the Express app inside a Neon Function, which hands over web Requests.
 * The app listens on this machine only and each request is passed through.
 */
const HOP_BY_HOP = new Set(['connection', 'keep-alive', 'transfer-encoding', 'upgrade'])

export async function start(root) {
  process.env.FRONTEND_DIST = path.join(root, 'dist')
  env.assertProductionReady()

  const applied = await applyMigrations(
    path.join(root, 'migrations'),
    process.env.DATABASE_URL_UNPOOLED || env.databaseUrl,
  )
  if (applied > 0) {
    console.log(`[release] applied ${applied} migrations`)
    await seedBaseData()
  }

  const server = createApp().listen(0, '127.0.0.1')
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject))
  const { port } = server.address()
  const agent = new http.Agent({ keepAlive: true })

  return function handle(request) {
    const url = new URL(request.url)
    return new Promise((resolve, reject) => {
      const upstream = http.request(
        {
          agent,
          host: '127.0.0.1',
          port,
          method: request.method,
          path: url.pathname + url.search,
          headers: Object.fromEntries([...request.headers].filter(([name]) => !HOP_BY_HOP.has(name))),
        },
        (res) => {
          const headers = new Headers()
          for (const [name, value] of Object.entries(res.headers)) {
            if (HOP_BY_HOP.has(name)) continue
            for (const item of [value].flat()) headers.append(name, item)
          }
          const empty = request.method === 'HEAD' || [204, 304].includes(res.statusCode)
          if (empty) res.resume()
          resolve(new Response(empty ? null : Readable.toWeb(res), { status: res.statusCode, headers }))
        },
      )
      upstream.on('error', reject)
      if (request.body) Readable.fromWeb(request.body).on('error', reject).pipe(upstream)
      else upstream.end()
    })
  }
}
