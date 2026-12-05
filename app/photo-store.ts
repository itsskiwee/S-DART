import { randomUUID } from 'node:crypto'
import { database } from './storage'

export function savePhoto(accountId: string, bytes: Uint8Array) {
  const id = randomUUID()
  const db = database()
  db.prepare('INSERT INTO photos VALUES (?, ?, ?, ?, ?)').run(id, accountId, 'image/jpeg', bytes, Date.now())
  db.prepare('DELETE FROM photos WHERE account = ? AND id NOT IN (SELECT id FROM photos WHERE account = ? ORDER BY created DESC, rowid DESC LIMIT 40)').run(accountId, accountId)
  return id
}

export async function readLimitedPhotoBody(request: Request, limit: number) {
  if (Number(request.headers.get('content-length')) > limit || !request.body) return null
  const reader = request.body.getReader()
  let length = 0
  const chunks: Uint8Array[] = []
  try {
    for (;;) {
      const result = await reader.read()
      if (result.done) return Buffer.concat(chunks, length)
      length += result.value.length
      if (length > limit) {
        await reader.cancel()
        return null
      }
      chunks.push(result.value)
    }
  } finally { reader.releaseLock() }
}
