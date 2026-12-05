import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { cookies } from 'next/headers'

let connection: DatabaseSync | undefined
export function database() {
  if (connection) return connection
  const directory = resolve(/*turbopackIgnore: true*/ process.env.SDART_DATA_DIR || 'data')
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(resolve(directory, 'sdart.sqlite'))
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=5000;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      bucket TEXT PRIMARY KEY, start INTEGER NOT NULL, count INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS photos (
      id TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id),
      mime TEXT NOT NULL, bytes BLOB NOT NULL, created INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS photos_account_time ON photos(account, created DESC);
  `)
  connection = db
  return db
}

export const sessionCookie = 'sdart_session'
export const labSessionCookie = 'sdart_lab_session'
export const sessionSeconds = 60 * 60 * 24 * 14
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')
export type Account = { id: string; username: string; name: string }
export async function currentAccount() {
  const jar = await cookies()
  for (const token of [jar.get(labSessionCookie)?.value, jar.get(sessionCookie)?.value]) {
    if (!token) continue
    const account = database().prepare(`
      SELECT accounts.id, accounts.username, accounts.name FROM sessions
      JOIN accounts ON accounts.id = sessions.account WHERE sessions.token = ? AND expires > ?
    `).get(hashToken(token), Date.now()) as Account | undefined
    if (account) return account
  }
  return undefined
}
export function passwordKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key)))
}
export async function verifyPassword(password: string, stored?: string) {
  const [salt, digest] = stored?.split(':') || ['sdart-missing-account', '0'.repeat(128)]
  const key = await passwordKey(password, salt)
  return timingSafeEqual(key, Buffer.from(digest, 'hex')) && Boolean(stored)
}
export async function encodePassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  return salt + ':' + (await passwordKey(password, salt)).toString('hex')
}
export function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  try { return Boolean(origin && new URL(origin).host === host) } catch { return false }
}
