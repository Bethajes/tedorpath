import { argon2, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

/**
 * Stands in for the `argon2` package on Neon, which cannot load its compiled
 * add-on. Same algorithm from Node.js 24 itself, same stored format, so hashes
 * made on either host work on the other.
 */
const derive = promisify(argon2)
const encode = (bytes) => bytes.toString('base64').replace(/=+$/, '')

export const argon2id = 2

const DEFAULTS = { memoryCost: 65536, timeCost: 3, parallelism: 4, hashLength: 32, type: argon2id }

/** Reads `$argon2id$v=19$m=…,t=…,p=…$nonce$digest`, with the settings in any order. */
function parse(stored) {
  const match = /^\$argon2id\$v=19\$([mtp]=\d+),([mtp]=\d+),([mtp]=\d+)\$([\w+/]+)\$([\w+/]+)$/.exec(stored)
  if (!match) throw new Error('Unsupported password hash.')
  const { m, t, p } = Object.fromEntries(match.slice(1, 4).map((pair) => pair.split('=')))
  return {
    memory: Number(m), passes: Number(t), parallelism: Number(p),
    nonce: Buffer.from(match[4], 'base64'), digest: Buffer.from(match[5], 'base64'),
  }
}

export async function hash(password, options) {
  const { memoryCost, timeCost, parallelism, hashLength, type } = { ...DEFAULTS, ...options }
  if (type !== argon2id) throw new Error('Only argon2id is supported.')
  const nonce = randomBytes(16)
  const digest = await derive('argon2id', {
    message: password, nonce, memory: memoryCost, passes: timeCost, parallelism, tagLength: hashLength,
  })
  return `$argon2id$v=19$m=${memoryCost},t=${timeCost},p=${parallelism}$${encode(nonce)}$${encode(digest)}`
}

export async function verify(stored, password) {
  const { digest, ...settings } = parse(stored)
  const actual = await derive('argon2id', { ...settings, message: password, tagLength: digest.length })
  return timingSafeEqual(actual, digest)
}

export function needsRehash(stored, options) {
  const { memoryCost, timeCost, parallelism } = { ...DEFAULTS, ...options }
  const { memory, passes, parallelism: lanes } = parse(stored)
  return memory !== memoryCost || passes !== timeCost || lanes !== parallelism
}

export default { argon2id, hash, needsRehash, verify }
