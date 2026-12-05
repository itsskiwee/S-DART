import { getCaptureAddress } from '../../capture-address'
import { randomBytes, randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { currentAccount, database, encodePassword, hashToken, isSameOrigin, labSessionCookie, sessionCookie, sessionSeconds, verifyPassword, type Account } from '../../storage'

const failure = (error: string, status: number) => NextResponse.json({ error }, { status })
export async function GET(request: Request) {
  return NextResponse.json({ account: await currentAccount() || null, captureUrl: getCaptureAddress(request) }, { headers: { 'Cache-Control': 'no-store' } })
}
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return failure('Open S-DART directly in your browser.', 403)
  const body = await request.json().catch(() => null)
  if (!body || !['register', 'login', 'logout'].includes(body.action)) return failure('Invalid account action.', 400)
  const db = database()
  if (body.action === 'logout') {
    const jar = await cookies()
    const cookie = jar.has(labSessionCookie) ? labSessionCookie : sessionCookie
    const token = jar.get(cookie)?.value
    if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(hashToken(token))
    const response = NextResponse.json({ account: null })
    response.cookies.delete(cookie)
    return response
  }
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : ''
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const password = body.password
  if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(username) || typeof password !== 'string' || password.length < 10 || password.length > 128) {
    return failure('Use a 3–32 character username and a 10–128 character password.', 400)
  }
  if (body.action === 'register' && (!name || name.length > 40)) return failure('Enter a display name up to 40 characters.', 400)
  const now = Date.now()
  const windowMs = 10 * 60 * 1000
  db.prepare('DELETE FROM attempts WHERE start < ?').run(now - windowMs)
  const attempt = db.prepare(`INSERT INTO attempts VALUES (?, ?, 1)
    ON CONFLICT(bucket) DO UPDATE SET count = count + 1 RETURNING count`).get(username, now)
  if (Number(attempt?.count) > 12) return failure('Too many attempts. Try again in 10 minutes.', 429)
  let account: Account
  if (body.action === 'register') {
    account = { id: randomUUID(), username, name }
    const encoded = await encodePassword(password)
    const result = db.prepare('INSERT OR IGNORE INTO accounts VALUES (?, ?, ?, ?)').run(account.id, username, name, encoded)
    if (!result.changes) return failure('That username is taken.', 409)
  } else {
    const existing = db.prepare('SELECT * FROM accounts WHERE username = ?').get(username) as (Account & { password: string }) | undefined
    if (!await verifyPassword(password, existing?.password) || !existing) return failure('Username or password did not match.', 401)
    account = { id: existing.id, username: existing.username, name: existing.name }
  }
  const jar = await cookies()
  for (const cookie of [sessionCookie, labSessionCookie]) {
    const previous = jar.get(cookie)?.value
    if (previous) db.prepare('DELETE FROM sessions WHERE token = ?').run(hashToken(previous))
  }
  db.prepare('DELETE FROM sessions WHERE expires <= ?').run(now)
  db.prepare('DELETE FROM attempts WHERE bucket = ?').run(username)
  const token = randomBytes(32).toString('base64url')
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(hashToken(token), account.id, now + sessionSeconds * 1000)
  const response = NextResponse.json({ account })
  response.cookies.delete(labSessionCookie)
  response.cookies.set(sessionCookie, token, {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: sessionSeconds,
    secure: new URL(request.headers.get('origin')!).protocol === 'https:',
  })
  return response
}
