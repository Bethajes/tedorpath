import { createHash, randomUUID } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

import pg from 'pg'

/**
 * Applies pending migrations and records them the way `prisma migrate deploy`
 * does, for a host that cannot run the Prisma command line. Only ever moves
 * forward. Returns how many were applied.
 */
export async function applyMigrations(folder, connectionString) {
  const names = readdirSync(folder, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
  const db = new pg.Client({ connectionString })
  await db.connect()
  try {
    // Several copies can start at once. The rest wait here, then find nothing to do.
    await db.query('SELECT pg_advisory_lock(72707369)')
    await db.query(`CREATE TABLE IF NOT EXISTS _prisma_migrations (
      id VARCHAR(36) PRIMARY KEY NOT NULL, checksum VARCHAR(64) NOT NULL, finished_at TIMESTAMPTZ,
      migration_name VARCHAR(255) NOT NULL, logs TEXT, rolled_back_at TIMESTAMPTZ,
      started_at TIMESTAMPTZ NOT NULL DEFAULT now(), applied_steps_count INTEGER NOT NULL DEFAULT 0)`)
    const { rows } = await db.query(
      'SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL',
    )
    const done = new Set(rows.map((row) => row.migration_name))
    let applied = 0
    for (const name of names) {
      if (done.has(name)) continue
      const sql = readFileSync(path.join(folder, name, 'migration.sql'))
      // All of it or none of it, together with the record that it ran.
      await db.query('BEGIN')
      try {
        await db.query(sql.toString('utf8'))
        await db.query(
          `INSERT INTO _prisma_migrations (id, checksum, migration_name, finished_at, applied_steps_count)
           VALUES ($1, $2, $3, now(), 1)`,
          [randomUUID(), createHash('sha256').update(sql).digest('hex'), name],
        )
        await db.query('COMMIT')
      } catch (error) {
        await db.query('ROLLBACK')
        throw new Error(`Migration ${name} failed: ${error.message}`, { cause: error })
      }
      applied += 1
    }
    return applied
  } finally {
    await db.end()
  }
}
