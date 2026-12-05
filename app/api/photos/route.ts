import { randomUUID } from 'node:crypto'
import { currentAccount, database, isSameOrigin } from '../../storage'

const failure = (error: string, status: number) => Response.json({ error }, { status })
const maxBytes = 4_000_000
export async function GET(request: Request) {
  const account = await currentAccount()
  if (!account) return failure('Sign in to open your photo inbox.', 401)
  const db = database()
  const id = new URL(request.url).searchParams.get('id')
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
  if (id) {
    const photo = db.prepare('SELECT mime, bytes FROM photos WHERE account = ? AND id = ?').get(account.id, id) as { mime: string; bytes: Uint8Array } | undefined
    if (!photo) return failure('Photo not found.', 404)
    return new Response(new Uint8Array(photo.bytes), { headers: { ...headers, 'Content-Type': photo.mime } })
  }
  const photos = db.prepare('SELECT id, created FROM photos WHERE account = ? ORDER BY created DESC, rowid DESC LIMIT 40').all(account.id)
  return Response.json({ photos }, { headers })
}
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return failure('Open the capture page directly in your browser.', 403)
  const account = await currentAccount()
  if (!account) return failure('Sign in to upload a photo.', 401)
  const type = request.headers.get('content-type')
  if (type !== 'image/jpeg') return failure('Upload a JPEG photo.', 415)
  const reader = request.body?.getReader()
  if (!reader) return failure('Choose a photo first.', 400)
  let length = 0
  const chunks: Uint8Array[] = []
  try {
    while (true) {
      const result = await reader.read()
      if (result.done) break
      length += result.value.length
      if (length > maxBytes) {
        await reader.cancel()
        return failure('Choose a photo smaller than 4 MB.', 413)
      }
      chunks.push(result.value)
    }
  } finally { reader.releaseLock() }
  const bytes = Buffer.concat(chunks)
  if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) return failure('This file is not a JPEG.', 415)
  const id = randomUUID()
  const db = database()
  db.prepare('INSERT INTO photos VALUES (?, ?, ?, ?, ?)').run(id, account.id, type, bytes, Date.now())
  db.prepare('DELETE FROM photos WHERE account = ? AND id NOT IN (SELECT id FROM photos WHERE account = ? ORDER BY created DESC, rowid DESC LIMIT 40)').run(account.id, account.id)
  return Response.json({ id }, { status: 201 })
}
