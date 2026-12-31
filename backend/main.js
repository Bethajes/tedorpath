import { createApp } from './src/app.js'
import { env } from './src/config/env.js'
import { closePrisma } from './src/lib/prisma.js'

env.assertProductionReady()

const server = createApp().listen(env.port, () => {
  console.log(`Tedor Tutors API listening on http://localhost:${env.port}`)
})

// Close the database pool so the process can exit cleanly.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await closePrisma()
      process.exit(0)
    })
  })
}
