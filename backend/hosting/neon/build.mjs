/**
 * Builds a release for Neon Functions into hosting/neon/out.
 *
 *   npm run build --prefix ../frontend && npm run build:neon
 */
import { createHash } from 'node:crypto'
import { globSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { gzipSync } from 'node:zlib'

import { build } from 'esbuild'

const here = import.meta.dirname
const backend = path.join(here, '../..')
const out = path.join(here, 'out')
rmSync(out, { recursive: true, force: true })
mkdirSync(out)

const common = { bundle: true, platform: 'node', target: 'node24', minify: true, logLevel: 'warning' }
await build({ ...common, entryPoints: [path.join(here, 'app.js')], format: 'cjs', outfile: path.join(out, 'app.cjs'), alias: { argon2: path.join(here, 'argon2.js') }, keepNames: true })
await build({ ...common, entryPoints: [path.join(here, 'loader.js')], format: 'esm', outfile: path.join(out, 'index.mjs') })

const files = { 'app.cjs': path.join(out, 'app.cjs') }
const add = (root, prefix) => {
  for (const name of globSync('**/*', { cwd: root })) {
    const file = path.join(root, name)
    if (statSync(file).isFile()) files[path.posix.join(prefix, name)] = file
  }
}
add(path.join(backend, '../frontend/dist'), 'dist')
add(path.join(backend, 'prisma/migrations'), 'migrations')

const release = gzipSync(
  JSON.stringify(Object.fromEntries(Object.entries(files).sort().map(([name, file]) => [name, readFileSync(file, 'base64')]))),
  { level: 9 },
)
writeFileSync(path.join(out, 'release.gz'), release)
console.log(`${Object.keys(files).length} files, ${(release.length / 1e6).toFixed(1)} MB`)
console.log(`RELEASE_SHA256=${createHash('sha256').update(release).digest('hex')}`)
