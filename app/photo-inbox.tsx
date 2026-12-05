'use client'
import { useEffect, useState } from 'react'
import { DropLink } from './drop-link'
import type { Account } from './storage'

type Photo = { id: string; created: number }
export function PhotoInbox({ account, captureUrl, onSignIn, onAdd }: {
  account: Account | null; captureUrl: string; onSignIn: () => void; onAdd: (id: string, file: File) => Promise<void>
}) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [issue, setIssue] = useState('')
  const [addIssue, setAddIssue] = useState('')
  const [busy, setBusy] = useState('')
  const [added, setAdded] = useState<string[]>([])
  useEffect(() => {
    if (!account) return
    let active = true
    let timer: ReturnType<typeof setTimeout>
    let previous = ''
    const controller = new AbortController()
    async function refresh() {
      try {
        const response = await fetch('/api/photos', { signal: controller.signal, cache: 'no-store' })
        if (!response.ok) throw new Error('Photo sync paused. Check your connection and sign-in.')
        const text = await response.text()
        if (active && text !== previous) { setPhotos(JSON.parse(text).photos); previous = text }
        if (active) setIssue('')
      } catch (error) {
        if (active) setIssue(error instanceof Error ? error.message : 'Photo sync interrupted.')
      } finally { if (active) timer = setTimeout(refresh, 2500) }
    }
    void refresh()
    return () => { active = false; controller.abort(); clearTimeout(timer) }
  }, [account])

  async function add(id: string) {
    setBusy(id)
    setAddIssue('')
    try {
      const response = await fetch('/api/photos?id=' + encodeURIComponent(id))
      if (!response.ok) throw new Error('Could not open that photo. Try again.')
      await onAdd(id, new File([await response.blob()], 'phone-photo.jpg', { type: 'image/jpeg' }))
      setAdded(ids => [...ids, id])
    } catch (error) { setAddIssue(error instanceof Error ? error.message : 'Could not add the photo.') }
    finally { setBusy('') }
  }
  const sharedLab = account?.username === '@esp32-lab'
  return <section className="photo-inbox" aria-labelledby="inbox-title">
    <h2 id="inbox-title">Phone photo inbox</h2>
    {account ? <>
      {sharedLab ? <p>Photos sent from either device appear here.</p> : <>
        <p>Open <a href={captureUrl}>the capture page</a> on your phone and sign in as <strong>@{account.username}</strong>.</p>
        {captureUrl && <p className="capture-url">{captureUrl}</p>}
      </>}
      {!sharedLab && <DropLink/>}
      {issue && <p role="status">{issue}</p>}
      {addIssue && <p role="alert">{addIssue}</p>}
      {photos.length ? <ul>{photos.map(photo => <li key={photo.id}>
        <img src={'/api/photos?id=' + encodeURIComponent(photo.id)} alt="" loading="lazy" />
        <div><time dateTime={new Date(photo.created).toISOString()}>{new Date(photo.created).toLocaleString()}</time>
        <button className="outline" disabled={Boolean(busy) || added.includes(photo.id)} onClick={() => add(photo.id)}>{added.includes(photo.id) ? 'On canvas' : 'Add to canvas'}</button></div>
      </li>)}</ul> : <p>No phone photos yet. New uploads appear here automatically.</p>}
    </> : <><p>Sign in on both devices to send a material photo from your phone.</p><button className="outline" onClick={onSignIn}>Sign in to sync photos</button></>}
  </section>
}
