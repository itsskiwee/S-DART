'use client'

import { useEffect, useState } from 'react'
import { randomCompetitorScore, randomRoughEntryScore } from './showcase-demo-data.mjs'

type DemoEntry = { id: string; title: string; materials: string; score: number; label: string }

const demoCreators = [
  ['Demo Creator 01', 'Bottle-cap rain garden'],
  ['Demo Creator 02', 'Cardboard shade finder'],
  ['Demo Creator 03', 'Fabric wind marker'],
  ['Demo Creator 04', 'Jar-lid seed sorter'],
  ['Demo Creator 05', 'Fold-flat supply caddy'],
  ['Demo Creator 06', 'Rain-chain tabletop model'],
  ['Demo Creator 07', 'Window-sill water catcher'],
  ['Demo Creator 08', 'Shared-space reading stand'],
  ['Demo Creator 09', 'Pocket-sized garden label'],
  ['Demo Creator 10', 'Reusable event sign base'],
  ['Demo Creator 11', 'Scrap-paper sorting tray'],
  ['Demo Creator 12', 'Mini canopy shadow test'],
]

export function DemoShowcase() {
  const [preview, setPreview] = useState('')
  const [materials, setMaterials] = useState('')
  const [idea, setIdea] = useState('')
  const [cohort, setCohort] = useState<DemoEntry[]>([])
  const [submittedEntries, setSubmittedEntries] = useState<DemoEntry[]>([])
  useEffect(() => {
    setCohort(demoCreators.map(([label, title], index) => ({ id: `demo-${index}`, label, title, materials: '', score: randomCompetitorScore() })))
  }, [])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  function submitEntry() {
    const nextNumber = submittedEntries.length + 1
    setSubmittedEntries(entries => [...entries, {
      id: `you-${nextNumber}`,
      title: idea.trim(),
      materials: materials.trim(),
      score: randomRoughEntryScore(),
      label: `You · staged demo entry ${nextNumber}`,
    }])
  }

  const leaderboard = [...cohort, ...submittedEntries].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
  const latestEntry = submittedEntries.at(-1)

  return <section className="demo-showcase"><header><p className="demo-ribbon">SHOWCASE SIMULATION · SYNTHETIC DATA</p><h1>One person’s trash. Your next creation.</h1><p>Use your one photo and your own idea to tell the story. Scores and example creators below are randomized for this presentation. Nothing enters the shared database.</p></header>
    <div className="demo-grid"><section className="demo-form"><h2>Your showcase entry</h2><label>Photo of the objects<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => { const file = event.target.files?.[0]; if (!file) return; if (preview) URL.revokeObjectURL(preview); setPreview(URL.createObjectURL(file)) }} /></label>{preview && <img className="demo-photo" src={preview} alt="Your uploaded materials for the staged showcase" />}<label>What objects or materials are in the photo?<textarea value={materials} onChange={event => setMaterials(event.target.value)} maxLength={1000} rows={3} placeholder="For example: a clean bottle, scraps of cardboard, fabric…" /></label><label>What could you build from them?<textarea value={idea} onChange={event => setIdea(event.target.value)} maxLength={1500} rows={4} placeholder="Write your own idea. This demo will show it as a showcase entry." /></label><button className="primary" disabled={!preview || !materials.trim() || !idea.trim()} onClick={submitEntry}>Add staged entry</button></section>
      <section className="demo-result" aria-live="polite"><div className="demo-score"><span>SHOWCASE SIMULATION · RANDOMIZED POINTS</span><strong>DEMO SCORE</strong><b>{latestEntry ? `${latestEntry.score} / 100` : '— / 100'}</b></div>{latestEntry ? <><h2>{latestEntry.title}</h2><p><strong>Materials:</strong> {latestEntry.materials}</p><p>This deliberately low, randomized score is part of the showcase simulation. It is not an originality or engineering evaluation.</p></> : <p>Add your photo, materials and idea to create a staged entry with a modest randomized score.</p>}<h3>Example leaderboard</h3><p className="demo-disclosure">Every example creator and score is synthetic. Your staged entries receive randomized demo points and stay in this preview.</p><ol>{leaderboard.map((entry, index) => <li key={entry.id} className={entry.id.startsWith('you-') ? 'demo-own-entry' : undefined}><span>{index + 1}</span><div><strong>{entry.title}</strong><small>{entry.label}</small></div><b>{entry.score}</b></li>)}</ol></section></div>
  </section>
}
