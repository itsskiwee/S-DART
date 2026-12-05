import { randomBytes } from 'node:crypto'
import { database, hashToken } from './storage'
import { savePhoto } from './photo-store'

const duration = 15 * 60_000
function dropDatabase() {
  const db = database()
  db.exec(`CREATE TABLE IF NOT EXISTS photo_drops (
    token TEXT PRIMARY KEY, account TEXT NOT NULL UNIQUE REFERENCES accounts(id),
    expires INTEGER NOT NULL, remaining INTEGER NOT NULL
  )`)
  return db
}

export function createDrop(accountId: string) {
  const token = randomBytes(18).toString('base64url')
  const expires = Date.now() + duration
  dropDatabase().prepare(`
    INSERT INTO photo_drops VALUES (?, ?, ?, 12)
    ON CONFLICT(account) DO UPDATE SET token = excluded.token, expires = excluded.expires, remaining = excluded.remaining
  `).run(hashToken(token), accountId, expires)
  return { token, expires }
}

const tokenPattern = /^[a-zA-Z0-9_-]{24}$/
export function activeDrop(token: string) {
  if (!tokenPattern.test(token)) return false
  return Boolean(dropDatabase().prepare('SELECT 1 FROM photo_drops WHERE token = ? AND expires > ? AND remaining > 0').get(hashToken(token), Date.now()))
}

export function putDropPhoto(token: string, bytes: Uint8Array) {
  if (!tokenPattern.test(token)) return false
  const db = dropDatabase()
  db.exec('BEGIN IMMEDIATE')
  try {
    const drop = db.prepare(`
      UPDATE photo_drops SET remaining = remaining - 1
      WHERE token = ? AND expires > ? AND remaining > 0 RETURNING account
    `).get(hashToken(token), Date.now())
    if (drop) savePhoto(String(drop.account), bytes)
    db.exec('COMMIT')
    return Boolean(drop)
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
