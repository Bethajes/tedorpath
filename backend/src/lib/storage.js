import { randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'

import { AwsClient } from 'aws4fetch'

import { env } from '../config/env.js'

/**
 * File storage. The only module that knows where bytes live: a folder on this
 * machine, or a private S3-compatible bucket when S3_BUCKET is set.
 *
 * `public` holds profile photos. `private` holds tutor documents, has no URL,
 * and is reached only through an authorised endpoint. In a bucket both are
 * private objects: photos are served by the API as well.
 */
const roots = {
  public: () => path.resolve(env.uploadDir),
  private: () => path.resolve(env.privateUploadDir),
}

const KEY = /^[0-9a-f-]{36}\.[a-z0-9]{2,5}$/

export const isStorageKey = (key) => KEY.test(key)

function assertKey(key) {
  // Keys are always generated here, so anything else is a bug or an attack.
  if (!isStorageKey(key)) throw new Error('Invalid storage key.')
}

const disk = {
  async put(area, key, buffer) {
    await mkdir(roots[area](), { recursive: true, mode: area === 'private' ? 0o700 : 0o755 })
    await writeFile(path.join(roots[area](), key), buffer, { flag: 'wx', mode: area === 'private' ? 0o600 : 0o644 })
  },
  async open(area, key) {
    const file = path.join(roots[area](), key)
    await stat(file)
    return createReadStream(file)
  },
  async remove(area, key) {
    await rm(path.join(roots[area](), key), { force: true })
  },
}

let client
async function s3(method, area, key, body) {
  client ??= new AwsClient({ ...env.s3Credentials, service: 's3' })
  const response = await client.fetch(`${env.s3Endpoint}/${env.s3Bucket}/${area}/${key}`, { method, body })
  if (response.ok || (method === 'DELETE' && response.status === 404)) return response
  await response.body?.cancel()
  throw new Error(`Object storage answered ${response.status} to ${method}.`)
}

const bucket = {
  put: (area, key, buffer) => s3('PUT', area, key, buffer),
  open: async (area, key) => Readable.fromWeb((await s3('GET', area, key)).body),
  remove: (area, key) => s3('DELETE', area, key),
}

const store = () => (env.s3Bucket ? bucket : disk)

export async function putFile(area, buffer, extension) {
  const key = `${randomUUID()}.${extension}`
  assertKey(key)
  await store().put(area, key, buffer)
  return key
}

export async function openFile(area, key) {
  assertKey(key)
  return store().open(area, key)
}

export async function removeFile(area, key) {
  assertKey(key)
  await store().remove(area, key)
}
