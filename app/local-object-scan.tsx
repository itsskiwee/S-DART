'use client'

import { useEffect, useRef, useState } from 'react'
import { recommendBuilds } from './build-recommendations'

type Detection = { class: string; score: number; bbox: number[] }
let modelPromise: Promise<import('@tensorflow-models/coco-ssd').ObjectDetection> | null = null

export function LocalObjectScan({ source, onDetections }: { source: string; onDetections: (items: Detection[]) => void }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [items, setItems] = useState<Detection[]>([])
  const [ideas, setIdeas] = useState<ReturnType<typeof recommendBuilds>>([])
  const attemptedSource = useRef('')

  async function scan() {
    if (!source) { setMessage('Add a photo to the canvas first.'); return }
    setBusy(true); setMessage('Loading the object detector for this browser…')
    try {
      setMessage('Preparing local vision (first use downloads the model)…')
      const [{ default: cocoSsd }, tf] = await Promise.all([import('@tensorflow-models/coco-ssd'), import('@tensorflow/tfjs')])
      await tf.ready()
      modelPromise ??= cocoSsd.load({ modelUrl: `${window.location.origin}/models/coco-ssd/model.json` })
      const model = await modelPromise
      const image = new Image()
      image.src = source
      await image.decode()
      const detected = await model.detect(image, 8, 0.35)
      const results = detected as Detection[]
      setItems(results); onDetections(results)
      setIdeas(recommendBuilds(results.map(item => item.class)))
      setMessage(results.length ? 'Local scan complete. Treat labels as guesses and correct them before building.' : 'No familiar objects detected. Try a clearer photo or label the objects yourself.')
    } catch (error) {
      modelPromise = null
      const detail = error instanceof Error ? error.message : String(error)
      console.error('Local object scan failed:', error)
      setMessage(`Local model failed to load or scan: ${detail.slice(0, 180)}. This does not require an OpenAI key. Refresh and try again; if it continues, use the manual materials field.`)
    } finally { setBusy(false) }
  }

  useEffect(() => {
    if (source && attemptedSource.current !== source) {
      attemptedSource.current = source
      void scan()
    }
  }, [source])

  return <section className="local-scan" aria-labelledby="local-scan-title">
    <h3 id="local-scan-title">Optional local object scan</h3>
    <p>The photo is analyzed on this device and is not sent to OpenAI. The model files are served by this app; scanning needs no API key or external model download.</p>
    <button className="outline" type="button" disabled={busy} onClick={scan}>{busy ? 'Scanning…' : 'Identify common objects on this device'}</button>
    <p role="status" aria-live="polite">{message}</p>
    {items.length > 0 && <ul>{items.map((item, index) => <li key={`${item.class}-${index}`}>{item.class} · {Math.round(item.score * 100)}% model confidence</li>)}</ul>}
    {items.length > 0 && <p>These are model predictions, not verified material types. Check the objects yourself.</p>}
    {ideas.length > 0 && <section className="build-ideas" aria-labelledby="build-ideas-title"><h4 id="build-ideas-title">Things you could make from this photo</h4><p>Local suggestions matched to: {items.map(item => item.class).join(', ')}. These are starting points—change them, combine them, or ignore them.</p>{ideas.map(idea => <article key={idea.id}><h5>{idea.title} <small>{idea.theme}</small></h5><p>{idea.idea}</p><p><strong>Try this:</strong> {idea.test}</p><small>Matched objects: {idea.matchedObjects.join(', ')}</small></article>)}</section>}
    {items.length > 0 && ideas.length === 0 && <p>No matching starter recipe yet. Use the detections as material clues and invent your own idea.</p>}
  </section>
}
