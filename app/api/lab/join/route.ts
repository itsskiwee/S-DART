import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { canJoinLab, labAccountId } from '../../../lab-room'
import { database, hashToken, labSessionCookie } from '../../../storage'

export function GET(request: Request) {
  const url = new URL(request.url)
  const token = url.searchParams.get('code') || ''
  if (!canJoinLab(request, token)) return new Response('Connect to S-DART-Lab and open the current link from its welcome portal.', { status: 403, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } })

  const db = database()
  db.prepare('INSERT OR IGNORE INTO accounts VALUES (?, ?, ?, ?)').run(labAccountId, '@esp32-lab', 'S-DART Lab', '')
  const session = randomBytes(32).toString('base64url')
  const lifetime = 12 * 60 * 60
  db.prepare('DELETE FROM sessions WHERE account = ? AND expires <= ?').run(labAccountId, Date.now())
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(hashToken(session), labAccountId, Date.now() + lifetime * 1000)
  const response = new NextResponse(null, { status: 303, headers: { Location: '/?lab=1', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } })
  response.cookies.set(labSessionCookie, session, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: lifetime })
  return response
}
