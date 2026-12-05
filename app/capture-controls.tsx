'use client'
import { useState, type ChangeEvent } from 'react'

async function openPhoto(file: File) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return { image: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() }
    } catch {
      // Some mobile browsers support camera formats through img only.
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const item = new Image()
      item.onload = () => resolve(item)
      item.onerror = () => reject(new Error('This browser could not open that image. Try a JPEG or PNG from your photo library.'))
      item.src = url
    })
    return { image, width: image.naturalWidth, height: image.naturalHeight, release: () => URL.revokeObjectURL(url) }
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}

async function jpegPhoto(file: File) {
  const photo = await openPhoto(file)
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1600 / Math.max(photo.width, photo.height))
    canvas.width = Math.max(1, Math.round(photo.width * scale))
    canvas.height = Math.max(1, Math.round(photo.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser cannot process the photo. Open the lab in Safari or Chrome.')
    context.drawImage(photo.image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', .84))
    if (!blob) throw new Error('Could not prepare that photo. Try choosing it from your library.')
    return blob
  } finally {
    photo.release()
  }
}

export function CaptureControls() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)

  async function upload(file: File) {
    setBusy(true)
    setFailed(false)
    setMessage('Preparing photo…')
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 20000)
    try {
      const photo = await jpegPhoto(file)
      setMessage('Sending photo to the shared inbox…')
      const response = await fetch('/api/photos', {
        method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: photo, signal: controller.signal,
      })
      if (!response.ok) {
        const result = await response.json().catch(() => null)
        throw new Error(result?.error || 'The laptop did not accept the photo. Reopen the lab and try again.')
      }
      setMessage('Photo sent. It is ready in the Design Lab photo inbox.')
    } catch (error) {
      setFailed(true)
      setMessage(error instanceof TypeError || controller.signal.aborted
        ? 'Could not reach the laptop. Keep both devices on S-DART-Lab and try again.'
        : error instanceof Error ? error.message : 'Could not send the photo.')
    } finally {
      clearTimeout(timeout)
      setBusy(false)
    }
  }

  function select(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (file) void upload(file)
  }

  return <>
    <div className="capture-actions file-pickers">
      <label>Take a photo<input type="file" accept="image/*" capture="environment" disabled={busy} onChange={select}/></label>
      <label>Choose from your library<input type="file" accept="image/*" disabled={busy} onChange={select}/></label>
    </div>
    <p className="capture-status" role={failed ? 'alert' : 'status'}>{message}</p>
  </>
}
