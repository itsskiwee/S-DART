'use client'

import { useEffect, useState } from 'react'

const demoCohort = [
  ['Demo Creator 01', 'Bottle-cap rain garden', 89],
  ['Demo Creator 02', 'Cardboard shade finder', 86],
  ['Demo Creator 03', 'Fabric wind marker', 82],
  ['Demo Creator 04', 'Jar-lid seed sorter', 79],
  ['Demo Creator 05', 'Fold-flat supply caddy', 77],
  ['Demo Creator 06', 'Rain-chain tabletop model', 75],
  ['Demo Creator 07', 'Window-sill water catcher', 73],
  ['Demo Creator 08', 'Shared-space reading stand', 71],
  ['Demo Creator 09', 'Pocket-sized garden label', 69],
  ['Demo Creator 10', 'Reusable event sign base', 67],
  ['Demo Creator 11', 'Scrap-paper sorting tray', 65],
  ['Demo Creator 12', 'Mini canopy shadow test', 63],
]

export function DemoShowcase() {
  const [preview, setPreview] = useState('')
  const [materials, setMaterials] = useState('')
  const [idea, setIdea] = useState('')
  const [submitted, setSubmitted] = useState(false)
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  return <section className="demo-showcase"><header><p className="demo-ribbon">SHOWCASE SIMULATION · SYNTHETIC DATA</p><h1>One person’s trash. Your next creation.</h1><p>Use your one photo and your own idea to tell the story. The result below is intentionally staged for presentation. It never enters the shared database.</p></header>
    <div className="demo-grid"><section className="demo-form"><h2>Your showcase entry</h2><label>Photo of the objects<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => { const file = event.target.files?.[0]; if (!file) return; if (preview) URL.revokeObjectURL(preview); setPreview(URL.createObjectURL(file)); setSubmitted(false) }} /></label>{preview && <img className="demo-photo" src={preview} alt="Your uploaded materials for the staged showcase" />}<label>What objects or materials are in the photo?<textarea value={materials} onChange={event => { setMaterials(event.target.value); setSubmitted(false) }} maxLength={1000} rows={3} placeholder="For example: a clean bottle, scraps of cardboard, fabric…" /></label><label>What could you build from them?<textarea value={idea} onChange={event => { setIdea(event.target.value); setSubmitted(false) }} maxLength={1500} rows={4} placeholder="Write your own idea. This demo will show it as a showcase entry." /></label><button className="primary" disabled={!preview || !materials.trim() || !idea.trim()} onClick={() => setSubmitted(true)}>Preview showcase result</button></section>
      <section className="demo-result" aria-live="polite"><div className="demo-score"><span>STAGED RESULT · NOT A REAL RATING</span><strong>RARE</strong><b>94 / 100</b></div>{submitted ? <><h2>{idea}</h2><p><strong>Materials:</strong> {materials}</p><p>This fixed result is for the showcase simulation. Real rarity requires comparison with genuine community submissions.</p></> : <p>Add your photo, materials and idea to preview the staged result.</p>}<h3>Example leaderboard</h3><p className="demo-disclosure">Every listed participant and score below is synthetic demo data.</p><ol>{submitted && <li className="demo-own-entry"><span>1</span><div><strong>{idea}</strong><small>You · staged demo entry</small></div><b>94</b></li>}{demoCohort.map(([name, title, score], index) => <li key={name}><span>{index + (submitted ? 2 : 1)}</span><div><strong>{title}</strong><small>{name} · synthetic demo entry</small></div><b>{score}</b></li>)}</ol></section></div>
  </section>
}
