/**
 * Creates an administrator, or promotes an existing account.
 *
 *   npm run admin:create -- --email you@example.com --name "Your Name"
 *
 * The password is asked for at a prompt, or read from ADMIN_PASSWORD, so it
 * does not end up in shell history. An existing account keeps its password.
 */
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { parseArgs } from 'node:util'

import { closePrisma, prisma } from '../src/lib/prisma.js'
import { createUserWithCredentials } from '../src/modules/auth/service.js'
import { registerSchema } from '../src/modules/auth/validation.js'

const { values } = parseArgs({ options: { email: { type: 'string' }, name: { type: 'string' } } })

async function askHidden(question) {
  let muted = false
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted) process.stdout.write(chunk, encoding)
      done()
    },
  })
  const prompt = createInterface({ input: process.stdin, output, terminal: true })
  const answer = prompt.question(question)
  muted = true
  const value = await answer
  prompt.close()
  process.stdout.write('\n')
  return value
}

try {
  const email = values.email?.trim().toLowerCase()
  if (!email) throw new Error('Pass --email.')

  const record = (id) =>
    prisma.auditLog.create({
      data: { action: 'ADMIN_CREATED', entityType: 'User', entityId: id, metadata: { via: 'command line' } },
    })

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } })
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: { role: 'ADMIN', status: 'ACTIVE' } })
    await record(existing.id)
    console.log(`${email} is now an administrator. Their password has not changed.`)
  } else {
    const password = process.env.ADMIN_PASSWORD || (await askHidden('Choose a password (12 or more characters): '))
    if (password.length < 12) throw new Error('Administrator passwords need at least 12 characters.')
    const input = registerSchema.parse({ email, password, name: values.name ?? 'Administrator' })
    const user = await createUserWithCredentials(input)
    await prisma.user.update({ where: { id: user.id }, data: { role: 'ADMIN', emailVerifiedAt: new Date() } })
    await record(user.id)
    console.log(`Created administrator ${email}. Sign in at /login.`)
  }
} catch (error) {
  console.error(error?.issues?.map((issue) => issue.message).join('\n') ?? error.message)
  process.exitCode = 1
} finally {
  await closePrisma()
}
