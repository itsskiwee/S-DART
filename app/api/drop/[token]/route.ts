import sharp from 'sharp'
import { activeDrop, putDropPhoto } from '../../../photo-drop'
import { readLimitedPhotoBody } from '../../../photo-store'

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params
  // A native form can send a null Origin under no-referrer. The drop token authorizes only this upload.
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') return new Response('Open the Photo Drop directly in Safari or Chrome.', { status: 403 })
  if (!/^[\w-]{24}$/.test(token)) return new Response('Photo Drop unavailable.', { status: 404 })
  const result = (status: string) => new Response(null, {
    status: 303,
    headers: { Location: '/drop/' + token + '?status=' + status, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  })
  if (!activeDrop(token)) return result('expired')
  const contentType = request.headers.get('content-type')
  if (!contentType?.startsWith('multipart/form-data;')) return result('format')
  try {
    const bytes = await readLimitedPhotoBody(request, 18_000_000)
    if (!bytes) return result('large')
    const submitted = await new Response(new Uint8Array(bytes), { headers: { 'Content-Type': contentType } }).formData()
    const file = submitted.get('photo')
    if (!(file instanceof File) || !file.size) return result('empty')
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000, pages: 1 })
    const metadata = await image.metadata()
    if (!['jpeg', 'png', 'webp', 'heif'].includes(metadata.format || '')) return result('format')
    const photo = await image.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 84 }).toBuffer()
    return result(putDropPhoto(token, photo) ? 'sent' : 'expired')
  } catch {
    return result('format')
  }
}
