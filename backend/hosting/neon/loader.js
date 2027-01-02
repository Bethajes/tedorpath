import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'

import { AwsClient } from 'aws4fetch'

/**
 * The deployed function. It is small and rarely changes: it fetches the release
 * named by RELEASE_SHA256, checks it, unpacks it and starts it. The first start
 * copies the release to the private bucket, and later starts read it there.
 */
const { RELEASE_URL, RELEASE_SHA256, S3_BUCKET } = process.env
const ROOT = '/run/release'

const s3 = new AwsClient({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
  service: 's3',
})
const stored = `${process.env.AWS_ENDPOINT_URL_S3?.replace(/\/+$/, '')}/${S3_BUCKET}/releases/${RELEASE_SHA256}`

const read = async (response) => {
  if (!response.ok) throw new Error(`status ${response.status}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  if (createHash('sha256').update(bytes).digest('hex') !== RELEASE_SHA256) throw new Error('checksum mismatch')
  return bytes
}

async function boot() {
  const bytes = await s3.fetch(stored).then(read).catch(async () => {
    const fresh = await read(await fetch(RELEASE_URL))
    await s3.fetch(stored, { method: 'PUT', body: fresh }).catch((e) => console.error('[release] not copied:', e.message))
    return fresh
  })
  for (const [name, data] of Object.entries(JSON.parse(gunzipSync(bytes)))) {
    const file = path.join(ROOT, name)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, Buffer.from(data, 'base64'))
  }
  return createRequire(`${ROOT}/`)('./app.cjs').start(ROOT)
}

let app
export default {
  async fetch(request) {
    try {
      app ??= boot()
      return await (await app)(request)
    } catch (error) {
      app = undefined
      console.error('[release] could not start:', error)
      return new Response('Tedor Tutors is starting. Please try again in a moment.', { status: 503 })
    }
  },
}
