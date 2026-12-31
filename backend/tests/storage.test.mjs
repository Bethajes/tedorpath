import assert from 'node:assert/strict'
import http from 'node:http'
import { after, before, test } from 'node:test'

import { openFile, putFile, removeFile } from '../src/lib/storage.js'
import { createApp } from '../src/app.js'

// A stand-in bucket: refuses unsigned requests, as a private bucket does.
const objects = new Map()
const bucket = http.createServer(async (req, res) => {
  if (!req.headers.authorization?.startsWith('AWS4-HMAC-SHA256 Credential=test-id/')) return res.writeHead(403).end()
  if (req.method === 'PUT') {
    objects.set(req.url, Buffer.concat(await req.toArray()))
    return res.end()
  }
  if (req.method === 'DELETE') return res.writeHead(objects.delete(req.url) ? 204 : 404).end()
  return objects.has(req.url) ? res.end(objects.get(req.url)) : res.writeHead(404).end()
})
let site

before(async () => {
  await new Promise((resolve) => bucket.listen(0, '127.0.0.1', resolve))
  Object.assign(process.env, {
    S3_BUCKET: 'files',
    AWS_ENDPOINT_URL_S3: `http://127.0.0.1:${bucket.address().port}`,
    AWS_ACCESS_KEY_ID: 'test-id',
    AWS_SECRET_ACCESS_KEY: 'test-secret',
    AWS_REGION: 'eu-central-1',
  })
  await new Promise((resolve) => (site = createApp().listen(0, '127.0.0.1', resolve)))
})
after(() => {
  delete process.env.S3_BUCKET
  bucket.close()
  site.close()
})

test('files go to the bucket and come back unchanged', async () => {
  const bytes = Buffer.from([0, 255, 1, 2, 3])
  const key = await putFile('private', bytes, 'pdf')
  assert.ok(objects.has(`/files/private/${key}`))
  assert.deepEqual(Buffer.concat(await (await openFile('private', key)).toArray()), bytes)
  await removeFile('private', key)
  await assert.rejects(openFile('private', key))
  await removeFile('private', key)
})

test('photos are served, documents are not, and no other key can be named', async () => {
  const base = `http://127.0.0.1:${site.address().port}/api/uploads/`
  const photo = await putFile('public', Buffer.from('photo'), 'png')
  const secret = await putFile('private', Buffer.from('secret'), 'pdf')
  const response = await fetch(base + photo)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'image/png')
  assert.equal(await response.text(), 'photo')
  for (const path of [secret, `..%2Fprivate%2F${secret}`, `%2e%2e/private/${secret}`]) {
    assert.equal((await fetch(base + path)).status, 404, path)
  }
  await assert.rejects(openFile('public', '../private/x.pdf'), /Invalid storage key/)
})
