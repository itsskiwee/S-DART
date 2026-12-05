import { randomBytes, timingSafeEqual } from 'node:crypto'
import { networkInterfaces } from 'node:os'
import { database } from './storage'

const gateway = 'http://192.168.4.1'
export const labAccountId = 'sdart-esp32-shared-room'
export function labAddress() {
  return Object.values(networkInterfaces()).flat().find(address =>
    address?.family === 'IPv4' && /^192\.168\.4\.(?!1$)\d+$/.test(address.address)
  )?.address
}

export function labToken() {
  const db = database()
  db.exec('CREATE TABLE IF NOT EXISTS lab_config (name TEXT PRIMARY KEY, value TEXT NOT NULL)')
  const existing = db.prepare("SELECT value FROM lab_config WHERE name = 'join'").get()
  if (existing) return String(existing.value)
  db.prepare("INSERT OR IGNORE INTO lab_config VALUES ('join', ?)").run(randomBytes(32).toString('base64url'))
  return String(db.prepare("SELECT value FROM lab_config WHERE name = 'join'").get()?.value)
}

export function canJoinLab(request: Request, token: string) {
  const address = labAddress()
  if (!address || new URL('http://' + request.headers.get('host')).hostname !== address) return false
  const expected = Buffer.from(labToken())
  const actual = Buffer.from(token)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

export async function announceLab() {
  if (!labAddress()) return
  const params = new URLSearchParams({ port: process.env.PORT || '3100', token: labToken() })
  try {
    await fetch(gateway + '/host', { method: 'POST', body: params, signal: AbortSignal.timeout(2000) })
  } catch {
    // The laptop can switch networks between address discovery and registration.
  }
}
