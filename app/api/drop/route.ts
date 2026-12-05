import QRCode from 'qrcode'
import { getCaptureAddress } from '../../capture-address'
import { createDrop } from '../../photo-drop'
import { currentAccount, isSameOrigin } from '../../storage'

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: 'Open Design Lab directly in your browser.' }, { status: 403 })
  const account = await currentAccount()
  if (!account) return Response.json({ error: 'Join the shared lab or sign in before opening a Photo Drop.' }, { status: 401 })
  const { token, expires } = createDrop(account.id)
  const url = new URL('/drop/' + token, getCaptureAddress(request) || request.url).href
  const qr = await QRCode.toDataURL(url, { width: 220, margin: 3, color: { dark: '#14291f', light: '#f5eee2' } })
  return Response.json({ url, expires, qr }, { headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } })
}
