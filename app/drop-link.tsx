'use client'
import { useState } from 'react'

export function DropLink() {
  const [drop, setDrop] = useState<{ url: string; expires: number; qr: string } | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function open() {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/drop', { method: 'POST' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setDrop(result)
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not open Photo Drop.') }
    finally { setBusy(false) }
  }
  return <div className="drop-link">
    <button className="outline" type="button" disabled={busy} onClick={open}>{busy ? 'Opening…' : drop ? 'Create a fresh link' : 'Open Photo Drop'}</button>
    {message && <p role="alert">{message}</p>}
    {drop && <div className="drop-ticket">
      <img src={drop.qr} width={144} height={144} alt="Scan to open Photo Drop on your phone"/>
      <div><h3>Scan to send a photo</h3><p>Open the link in your phone’s browser.</p>
        <p><a className="capture-url" href={drop.url} target="_blank" rel="noreferrer">{drop.url}</a></p>
        <small>Upload only · Expires at {new Date(drop.expires).toLocaleTimeString([], {hour:'numeric', minute:'2-digit'})}</small>
      </div>
    </div>}
  </div>
}
