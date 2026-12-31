import { randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { env } from '../config/env.js'

/**
 * File storage. The only module that knows where bytes live, so moving to an
 * object store means replacing this file and nothing else.
 *
 * `public` holds profile photos and is served statically. `private` holds
 * tutor documents, has no URL, and is reached only through an authorised
 * endpoint.
 */
const roots = {
  public: () => path.resolve(env.uploadDir),
  private: () => path.resolve(env.privateUploadDir),
}

const KEY = /^[0-9a-f-]{36}\.[a-z0-9]{2,5}$/

function locate(area, key) {
  // Keys are always generated here, so anything else is a bug or an attack.
  if (!KEY.test(key)) throw new Error('Invalid storage key.')
  return path.join(roots[area](), key)
}

export async function putFile(area, buffer, extension) {
  const key = `${randomUUID()}.${extension}`
  await mkdir(roots[area](), { recursive: true, mode: area === 'private' ? 0o700 : 0o755 })
  await writeFile(locate(area, key), buffer, { flag: 'wx', mode: area === 'private' ? 0o600 : 0o644 })
  return key
}

export async function openFile(area, key) {
  const file = locate(area, key)
  await stat(file)
  return createReadStream(file)
}

export async function removeFile(area, key) {
  await rm(locate(area, key), { force: true })
}
