'use client'

import { ArrowDown, ArrowLeft, ArrowRight, Camera, Droplets, Leaf, Mic, PenTool, Sprout, Sun, Volume2 } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { AccountForm } from './account-client'
import { PhotoInbox } from './photo-inbox'
import { CaptureControls } from './capture-controls'
import { DropLink } from './drop-link'
import type { Account } from './storage'
import type { Editor } from 'tldraw'
import { missions, score, total, type Entry } from './engine'
import { evaluateChallenge } from './challenge.mjs'
import { challengePrompts, promptThemes } from './challenge-prompts'
import { LocalObjectScan } from './local-object-scan'
import { CommunityHub } from './community-hub'
import { DemoShowcase } from './demo-showcase'

const Canvas = dynamic(() => import('./canvas'), { ssr: false, loading: () => <p>Opening workbench…</p> })
const icons = [Sun, Sprout, Droplets, Leaf]
const tabs = ['Missions', 'Design Lab', 'Leaderboard', 'Community', 'Showcase Demo', 'Experimental Lab'] as const
type Tab = typeof tabs[number]
const rubric = ['Prototype tested', 'Uses recovered materials efficiently', 'Addresses the mission brief']

export default function Home() {
  const [tab, setTab] = useState<Tab>('Missions')
  const [highlight, setHighlight] = useState<string | null>(null)
  const [mission, setMission] = useState(missions[0])
  const [localName, setName] = useState('')
  const [account, setAccount] = useState<Account | null>(null)
  const [captureUrl, setCaptureUrl] = useState('')
  const [openedFromLab, setOpenedFromLab] = useState(false)
  const [accountChecked, setAccountChecked] = useState(false)
  const name = account?.name || localName
  const [profileOpen, setProfileOpen] = useState(false)
  const [entries, setEntries] = useState<Entry[]>([])
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [blueprint, setBlueprint] = useState('')
  const [challengeMode, setChallengeMode] = useState(false)
  const [nichePrompt, setNichePrompt] = useState('')
  const [promptTheme, setPromptTheme] = useState('All themes')
  const [creationIntent, setCreationIntent] = useState('Useful invention')
  const [inventoryImage, setInventoryImage] = useState('')
  const [challengeEvaluation, setChallengeEvaluation] = useState<any>(null)
  const [assisted, setAssisted] = useState(false)
  const [buildStatus, setBuildStatus] = useState('Proposed design')
  const [measurement, setMeasurement] = useState('')
  const [measurementSource, setMeasurementSource] = useState('Self-reported')
  const [challengeEntries, setChallengeEntries] = useState<any[]>([])
  const [iterations, setIterations] = useState<any[]>([])
  const [feedback, setFeedback] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [checks, setChecks] = useState([false, false, false])
  const [safe, setSafe] = useState(false)
  const [preview, setPreview] = useState(false)
  const [selected, setSelected] = useState<Entry | null>(null)
  const editor = useRef<Editor | null>(null)
  const photo = useRef('')
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('lab') === '1') {
      setOpenedFromLab(true)
      setTab('Design Lab')
    }
    setName(localStorage.getItem('sdart-name') || '')
    try { setChallengeEntries(JSON.parse(localStorage.getItem('sdart-challenge-entries') || '[]')) } catch {}
    setCaptureUrl(window.location.origin + '/capture')
    let active = true
    const refresh = () => {
      fetch('/api/account').then(response => response.json()).then(result => {
        if (!active) return
        setAccount(result.account)
        setCaptureUrl(result.captureUrl || window.location.origin + '/capture')
      }).catch(() => {}).finally(() => { if (active) setAccountChecked(true) })
    }
    refresh()
    window.addEventListener('focus', refresh)
    return () => { active = false; window.removeEventListener('focus', refresh) }
    try { setEntries(JSON.parse(localStorage.getItem('sdart-entries') || '[]')) } catch {}
  }, [])
  useEffect(() => {
    try {
      const draft = JSON.parse(localStorage.getItem('sdart-draft-' + mission.id) || '{}')
      setTitle(draft.title || '')
      setNotes(draft.notes || '')
      setBlueprint(draft.blueprint || '')
      const challenge = JSON.parse(localStorage.getItem('sdart-challenge-draft-' + mission.id) || '{}')
      setNichePrompt(challenge.nichePrompt || '')
      setIterations(challenge.iterations || [])
    } catch {}
  }, [mission.id])
  function saveDraft(nextTitle: string, nextNotes: string, nextBlueprint: string) {
    setTitle(nextTitle)
    setNotes(nextNotes)
    setBlueprint(nextBlueprint)
    localStorage.setItem('sdart-draft-' + mission.id, JSON.stringify({ title: nextTitle, notes: nextNotes, blueprint: nextBlueprint }))
    localStorage.setItem(`sdart-challenge-draft-${mission.id}`, JSON.stringify({ title: nextTitle, notes: nextNotes, blueprint: nextBlueprint, nichePrompt, iterations }))
  }
  function navigate(next: Tab, showMissions = false) {
    const update = () => {
      flushSync(() => {
        setStatus('')
        setPreview(false)
        setTab(next)
        setProfileOpen(false)
      })
      if (showMissions) document.getElementById('missions')?.scrollIntoView({ behavior: 'instant' })
      else window.scrollTo({ top: 0, behavior: 'instant' })
    }
    if (next !== tab && document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(update)
    } else update()
  }
  function start(item: typeof mission) {
    if (item.id !== mission.id) {
      photo.current = ''
      setFeedback('')
      setSafe(false)
      setChecks([false, false, false])
    }
    setMission(item)
    setChallengeMode(true)
    navigate('Design Lab')
  }
  async function addPhoto(file: File) {
    if (!editor.current) throw new Error('Wait for the canvas to open and try again.')
    if (file.size > 4_000_000) throw new Error('Choose a photo smaller than 4 MB.')
    const instance = editor.current
    const source = await asDataUrl(file)
    const { placePhoto } = await import('./canvas')
    await placePhoto(instance, source, file)
    photo.current = source
    setInventoryImage(source)
    setStatus('Photo added to the canvas.')
  }
  async function assist(mode: string) {
    if (mode === 'idea' && !photo.current && !notes.trim()) {
      setStatus('Add a photo or describe your materials first.')
      return
    }
    setStatus('')
    setBusy(true)
    try {
      const ids = editor.current?.getCurrentPageShapeIds()
      const drawing = mode !== 'scan' && ids?.size ? (await editor.current?.toImage([...ids], { format: 'jpeg', scale: 0.5 }))?.blob : undefined
      const image = drawing ? await asDataUrl(drawing) : photo.current
      const response = await fetch('/api/assist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, prompt: mission.brief + '\n' + title + '\n' + notes, photo: image }),
      })
      const result = await response.json()
      if (mode === 'idea' && (response.status === 503 || response.status === 502)) {
        setFeedback(mission.idea)
        return
      }
      if (!response.ok) throw new Error(result.error)
      if (mode === 'blueprint') saveDraft(title, notes, result.text)
      else { setFeedback(result.text); if (mode === 'idea') setAssisted(true) }
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Assistance is unavailable.') }
    finally { setBusy(false) }
  }
  async function evaluateDesign() {
    if (!editor.current || !title.trim() || notes.trim().length < 20) { setStatus('First sketch your own invention in tldraw and describe it in at least 20 characters.'); return }
    if (!editor.current.getCurrentPageShapes().some(shape => shape.type === 'image')) { setStatus('Start with a photo of the discarded materials. Add it to the canvas, then sketch and describe what you want to make.'); return }
    setBusy(true); setStatus('');
    const previous = (() => { try { return JSON.parse(localStorage.getItem('sdart-challenge-entries') || '[]') } catch { return [] } })()
    const words = new Set((notes.toLowerCase().match(/[a-z]{4,}/g) || []))
    const comparisons = previous.filter((entry: any) => entry.mission === mission.id)
    const similarity = comparisons.length ? Math.max(...comparisons.map((entry: any) => {
      const other = new Set((String(entry.notes).toLowerCase().match(/[a-z]{4,}/g) || []));
      return [...words].filter(word => other.has(word)).length / Math.max(1, new Set([...words, ...other]).size)
    })) : 0
    const rarity = Math.round(100 * (1 - similarity))
    try {
      const ids = editor.current.getCurrentPageShapeIds()
      const snapshot = ids.size ? await editor.current.toImage([...ids], { format: 'jpeg', scale: 0.4 }) : null
      const canvasImage = snapshot?.blob ? await asDataUrl(snapshot.blob) : photo.current
      const response = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'challenge-evaluate', prompt: `${nichePrompt || mission.brief}\nParticipant's aim: ${creationIntent}`, design: `${title}\n${notes}`, photo: canvasImage }) })
      if (!response.ok) throw new Error('offline')
      const result = await response.json()
      const scores = result.scores
      const evaluated = evaluateChallenge({ originality: rarity, resourcefulness: scores.resourcefulness, buildability: scores.buildability, usefulness: scores.usefulness, visualCoherence: scores.visualCoherence, comparisons: comparisons.length })
      setChallengeEvaluation(evaluated); setFeedback(result.feedback); addCanvasNote(`AI feedback\n${result.feedback}`)
      recordIteration(evaluated, result.feedback)
    } catch {
      const evaluated = evaluateChallenge({ originality: rarity, resourcefulness: Math.min(100, Math.round(notes.length / 2)), buildability: Math.min(100, Math.round((blueprint.length + 20) / 3)), usefulness: 50, visualCoherence: 50, comparisons: comparisons.length })
      setChallengeEvaluation({ ...evaluated, provenance: 'Offline heuristic from your text only; no image understanding or AI evaluation.' })
      setFeedback('Offline estimate uses your written notes only. It cannot assess the canvas or certify safety. Add a blueprint and refine your design.'); addCanvasNote('Offline feedback\nThis is a text-only estimate.');
      recordIteration(evaluated, 'Offline text-only estimate')
    } finally { setBusy(false) }
  }
  function recordIteration(evaluation: any, comment: string) {
    const next = [...iterations, { createdAt: new Date().toISOString(), title, notes, evaluation, comment }]
    setIterations(next)
    localStorage.setItem(`sdart-challenge-draft-${mission.id}`, JSON.stringify({ title, notes, blueprint, nichePrompt, iterations: next }))
  }
  async function generateStructuredBlueprint() {
    if (!notes.trim()) { setStatus('Add your own design notes before generating build steps.'); return }
    setBusy(true)
    try {
      const response = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'blueprint', prompt: `Return JSON only: {"materials":[],"tools":[],"steps":[],"test":"","assumptions":[]}. Do not invent measurements. Flag uncertainty and avoid hazardous procedures. Design: ${title}\n${notes}` }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      const parsed = JSON.parse(data.text.replace(/^```json\s*|```$/g, '').trim())
      if (!Array.isArray(parsed.steps) || parsed.steps.some((step: any) => typeof step !== 'string')) throw new Error('Invalid blueprint')
      saveDraft(title, notes, JSON.stringify(parsed, null, 2))
    } catch {
      saveDraft(title, notes, JSON.stringify({ materials: [], tools: [], steps: [`Review your sketch and identify the parts to reuse.`, `Arrange the parts without fastening them and check that the design serves the prompt.`, `Build a small prototype using only low-risk methods and confirmed dimensions.`], test: mission.test, assumptions: ['Confirm object materials, dimensions, and safe joining methods before building.'] }, null, 2))
      setStatus('AI is unavailable. Added an editable offline blueprint template; confirm materials and dimensions yourself.')
    }
    finally { setBusy(false) }
  }
  function submitChallenge() {
    if (!name.trim()) { setProfileOpen(true); setStatus('Set your display name to submit.'); return }
    if (!challengeEvaluation || !title.trim() || !notes.trim() || !blueprint.trim()) { setStatus('Create your design, evaluate it, and add a blueprint before submitting.'); return }
    const entry = { id: crypto.randomUUID(), mission: mission.id, author: name, title, notes, blueprint, prompt: nichePrompt, creationIntent, evaluation: challengeEvaluation, assisted, buildStatus, measurement: measurement.trim() || null, measurementSource: measurement.trim() ? measurementSource : null, iterations }
    const next = [...challengeEntries, entry]
    localStorage.setItem('sdart-challenge-entries', JSON.stringify(next)); setChallengeEntries(next)
    setStatus('Challenge entry submitted to this browser’s leaderboard.')
  }
  async function addCanvasNote(text: string) {
    if (!editor.current) return
    const { createShapeId, toRichText } = await import('tldraw')
    const bounds = editor.current.getViewportPageBounds()
    editor.current.createShape({ id: createShapeId(), type: 'text', x: bounds.center.x, y: bounds.center.y, props: { richText: toRichText(text), w: 260, size: 's' } })
  }
  function submit() {
    if (!name.trim()) { setProfileOpen(true); setStatus('Set your display name, then submit again.'); return }
    if (!title.trim() || notes.trim().length < 20 || !blueprint.trim() || !safe) {
      setStatus('Add a title, at least 20 characters of design notes, a blueprint and a safety confirmation.')
      return
    }
    if (/\b(asbestos|mains voltage|pressurized fuel|lithium battery disassembly)\b/i.test(notes + ' ' + blueprint)) {
      setStatus('Revise the blueprint to remove hazardous materials or procedures before submitting.')
      return
    }
    const scores = score(notes, entries.filter(entry => entry.mission === mission.id).map(entry => entry.description.split('\n\n')[0]), checks)
    const next = [...entries, { id: Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join(''), mission: mission.id, author: name, title, description: notes + '\n\n' + blueprint, scores }]
    localStorage.setItem('sdart-entries', JSON.stringify(next))
    setEntries(next)
    navigate('Leaderboard')
  }
  return <>
    <header className={tab === 'Missions' ? 'site-header poster-header' : 'site-header interior-header'}><div className="header-inner">
      <button className="wordmark" onClick={() => navigate('Missions')}><span className="brand-icon"><Leaf size={20} /></span>S-DART<span className="period">.</span></button>
      <nav aria-label="Main navigation">{tabs.map(item => <button key={item} aria-current={item === tab ? 'page' : undefined} onClick={() => {
        if (item === 'Missions' && tab === 'Missions') document.getElementById('missions')?.scrollIntoView()
        else navigate(item, item === 'Missions')
      }}>{item}</button>)}</nav>
      <button className="outline profile-button" onClick={() => setProfileOpen(!profileOpen)} aria-expanded={profileOpen}>{name || 'Sign in'}</button>
    </div></header>
    <main className={tab === 'Missions' ? 'home-main' : 'app-main'}>
      {profileOpen && <aside className="profile" aria-labelledby="profile-title"><div className="profile-heading"><h2 id="profile-title">Your account</h2><button className="outline" onClick={() => setProfileOpen(false)}>Close</button></div>
        <AccountForm account={account} onChange={value => { setAccount(value); if (value) setProfileOpen(false) }}/>
        {!account && <details className="guest-profile"><summary>Use a local display name instead</summary><form onSubmit={event => {
          event.preventDefault()
          const value = String(new FormData(event.currentTarget).get('name')).trim()
          if (!value) return
          localStorage.setItem('sdart-name', value)
          setName(value)
          setProfileOpen(false)
        }}><label>Guest display name<input required maxLength={24} name="name" defaultValue={localName}/></label><button className="outline">Save profile</button></form></details>}
      </aside>}
      {tab === 'Missions' && <>
        <section className="poster" aria-labelledby="poster-title">
          <picture className="poster-art" aria-hidden="true">
            <source media="(max-width: 700px)" srcSet="/city-portrait.webp" />
            <img src="/city-landscape.webp" alt="" fetchPriority="high" />
          </picture>
          <div className="poster-type">
            <h1 id="poster-title"><span>DON’T JUST RECYCLE.</span><span>Reinvent your city.</span></h1>
            <p>Turn discarded materials into practical inventions for your community.</p>
            <a className="poster-action" href="#missions">Explore missions <ArrowDown size={17}/></a>
          </div>
          <div className="poster-imprint"><span>The city we make</span><a href="#halton">Oakville, Halton Region <ArrowDown size={13}/></a></div>
        </section>
        <HaltonChapter/>
        <section className="board" id="missions" aria-labelledby="missions-heading">
          <header className="board-heading">
            <h2 id="missions-heading">Mission board</h2>
            <p>Start with a place you know and something you can salvage.</p>
          </header>
          <article className="mission-feature" aria-labelledby="featured-mission">
            <PrototypeStudy/>
            <div className="mission-copy">
              <h3 id="featured-mission">{missions[0].title}</h3>
              <p className="mission-category">{missions[0].category}</p>
              <p>{missions[0].brief}</p>
              <dl><div><dt>What to build with</dt><dd>{missions[0].materials}</dd></div><div><dt>How to test it</dt><dd>{missions[0].test}</dd></div></dl>
              <button className="primary" onClick={() => start(missions[0])}>Open in Design Lab <ArrowRight size={17}/></button>
            </div>
          </article>
          <div className="mission-register" aria-label="More missions">
            {missions.slice(1).map((item, index) => {
              const Icon = icons[(index + 1) % icons.length]
              return <article key={item.id} className="register-entry">
                <h3><button className="mission-choice" aria-expanded={highlight === item.id} aria-controls={'brief-' + item.id} onClick={() => setHighlight(highlight === item.id ? null : item.id)}>
                  <Icon size={22}/><strong>{item.title}</strong><small>{item.category}</small><ArrowDown size={17}/>
                </button></h3>
                <div className="register-brief" id={'brief-' + item.id} hidden={highlight !== item.id}>
                  <div className="mission-expanded">
                    <img src={'/mission-' + item.id + '.webp'} alt="" loading="lazy" />
                    <div><p>{item.brief}</p><p><strong>What to build with</strong><br/>{item.materials}</p>
                    <p><strong>How to test it</strong><br/>{item.test}</p>
                    <button className="primary" onClick={() => start(item)}>Open in Design Lab <ArrowRight size={17}/></button></div>
                  </div>
                </div>
              </article>
            })}
          </div>
        </section>
      </>}
      {tab === 'Design Lab' && <section className="design-section">
        <button className="back" onClick={() => navigate('Missions', true)}><ArrowLeft size={16}/> Mission board</button>
        <FolioTitle title={mission.title} context="Design Lab">{mission.brief}</FolioTitle>
        <div className="challenge-panel"><strong>One person’s trash. Your next creation.</strong><p>Start with what you found. Put a photo of your discarded materials on the canvas, then decide what they could become: a useful invention or a piece to show off. AI feedback is optional and comes after your own design.</p><div className="actions"><label className="outline upload"><Camera size={16}/> Photograph or choose materials<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async event => { const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; try { await addPhoto(file) } catch (error) { setStatus(error instanceof Error ? error.message : 'Could not add the photo.') } }} /></label></div>{inventoryImage && <LocalObjectScan source={inventoryImage} onDetections={items => { const list = items.map(item => `${item.class} (${Math.round(item.score * 100)}%)`).join(', '); const suggestion = `Local vision guesses: ${list}. Verify materials yourself.`; setNotes(previous => previous.includes('Local vision guesses:') ? previous.replace(/Local vision guesses:[^\n]*/, suggestion) : [previous, suggestion].filter(Boolean).join('\n')); void addCanvasNote(suggestion) }} />}<label>What do you want to make?<select value={creationIntent} onChange={event => setCreationIntent(event.target.value)}><option>Useful invention</option><option>Art or showcase piece</option><option>Something unexpected</option></select></label><details><summary>Want a mission or an idea starter?</summary><p>{challengePrompts.length} fictional classroom starters; they are not evidence or impact claims.</p><label>Browse prompt themes<select value={promptTheme} onChange={event => setPromptTheme(event.target.value)}><option>All themes</option>{promptThemes.map(theme => <option key={theme}>{theme}</option>)}</select></label><label>Ready-made idea starter<select value="" onChange={event => { const choice = challengePrompts.find(item => item.id === event.target.value); if (choice) setNichePrompt(choice.prompt) }}><option value="">Choose an optional starter…</option>{challengePrompts.filter(item => promptTheme === 'All themes' || item.theme === promptTheme).map(item => <option key={item.id} value={item.id}>{item.theme} · {item.level} — {item.prompt}</option>)}</select></label></details><label>Your idea or community need (optional)<input value={nichePrompt} onChange={event => { setNichePrompt(event.target.value); localStorage.setItem(`sdart-challenge-draft-${mission.id}`, JSON.stringify({ title, notes, blueprint, nichePrompt: event.target.value, iterations, creationIntent })) }} placeholder="What could these materials become?" /></label><div className="actions"><button className="outline" onClick={() => { setChallengeMode(false); setNichePrompt(''); setMission({ ...missions[0], id: 'free-build', title: 'Free build', brief: 'Invent something useful for your community from the objects you have.' }) }}>Free build</button><button className="outline" onClick={() => { setChallengeMode(true); setMission(missions[0]) }}>Community missions</button><button className="outline" disabled={busy} onClick={evaluateDesign}>Evaluate my design</button></div>{challengeEvaluation && <p role="status"><b>{challengeEvaluation.total}/100</b> · Originality {challengeEvaluation.originalityStatus === 'provisional' ? 'provisional: fewer than 3 comparable entries in this browser' : `compared with ${challengeEvaluation.comparisonCount} local submissions using text overlap`} · {challengeEvaluation.provenance}</p>}</div>
        {account?.username === '@esp32-lab' ? <section className="lab-capture" aria-labelledby="lab-capture-title">
          <div className="lab-room-strip"><h2 id="lab-capture-title">Shared ESP32 lab</h2><a href="#inbox-title">Open photo inbox <ArrowDown size={15}/></a></div>
          <div className="lab-capture-tools">
            <div><p>Take or choose a photo to send it to both devices.</p><CaptureControls/></div>
            <aside className="lab-drop-option" aria-label="Photo Drop for phones"><p>Sending from another device?</p><DropLink/></aside>
          </div>
          <p className="capture-help">If the Wi-Fi sign-in window won’t open the picker, open <a href="http://192.168.4.1">the ESP32 portal</a> in Safari or Chrome and join there.</p>
        </section> : openedFromLab && accountChecked && <p className="lab-capture" role="status">The shared lab session is unavailable. Open <a href="http://192.168.4.1">the ESP32 portal</a> in your browser and select <strong>Open shared lab</strong> again.</p>}
        <div className="workbench">
          <div><Canvas mission={mission.id} onMount={value => { editor.current = value }} />
          <div className="actions"><label className="outline upload"><Camera size={16}/> Add photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            try { await addPhoto(file) }
            catch (error) { setStatus(error instanceof Error ? error.message : 'Could not add the photo.') }
          }}/></label><button className="outline" disabled={!inventoryImage} onClick={() => document.getElementById('local-object-scan-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Scan objects locally</button></div>
          <PhotoInbox key={(account?.id || 'guest') + '-' + mission.id} account={account} captureUrl={captureUrl} onSignIn={() => {
            setProfileOpen(true)
            window.scrollTo({ top: 0 })
          }} onAdd={(_, file) => addPhoto(file)}/></div>
          <div className="design-notes"><h2><PenTool size={21}/> Design notes</h2>
            <label>Invention name<input value={title} onChange={event => saveDraft(event.target.value, notes, blueprint)} maxLength={100}/></label>
            <label>Materials and design<textarea value={notes} onChange={event => saveDraft(title, event.target.value, blueprint)} placeholder="What did you salvage? How do the pieces fit together?" rows={5}/></label>
            <div className="actions"><button className="outline" onClick={() => dictate(value => saveDraft(title, [notes, value].filter(Boolean).join(' '), blueprint), setStatus)}><Mic size={16}/> Dictate</button><button className="outline" disabled={busy} onClick={() => assist('review')}>AI design review · requires API key</button><button className="outline" disabled={busy} onClick={() => assist('idea')}>Optional AI idea · requires API key</button></div>
            {feedback && <div className="feedback"><p>{feedback}</p><button className="outline" onClick={() => speak(feedback)}><Volume2 size={16}/> Read aloud</button></div>}
            <label>Assembly blueprint<textarea value={blueprint} onChange={event => saveDraft(title, notes, event.target.value)} placeholder="Write the steps in the order someone else would build them." rows={6}/></label>
            <div className="actions"><button className="outline" disabled={busy} onClick={generateStructuredBlueprint}>Generate structured blueprint</button></div>
            <div className="actions"><button className="outline" disabled={busy} onClick={() => assist('blueprint')}>{busy ? 'Working…' : 'Draft with AI'}</button>{blueprint && <button className="outline" onClick={() => setPreview(!preview)} aria-expanded={preview}>Preview blueprint</button>}</div>
            {preview && blueprint && <Blueprint text={blueprint}/>}
            <details className="test-note"><summary>Prototype test</summary><p>{mission.test}</p></details>
            <fieldset><legend>Submission evidence</legend>{rubric.map((label, index) => <label className="check" key={label}><input type="checkbox" checked={checks[index]} onChange={event => setChecks(checks.map((value, position) => position === index ? event.target.checked : value))}/>{label}</label>)}<label className="check"><input type="checkbox" checked={safe} onChange={event => setSafe(event.target.checked)}/>I reviewed the design for hazards.</label></fieldset>
            <button className="primary" onClick={submit}>Submit invention <ArrowRight size={17}/></button>
            <section className="challenge-panel" aria-label="Challenge submission"><h2>Challenge build evidence</h2><label>Build status<select value={buildStatus} onChange={e => setBuildStatus(e.target.value)}><option>Proposed design</option><option>Physical build completed</option></select></label><label>Optional measurement<input value={measurement} onChange={e => setMeasurement(e.target.value)} placeholder="Value and unit; leave blank if not measured" /></label><label>Measurement source<select value={measurementSource} onChange={e => setMeasurementSource(e.target.value)}><option>Self-reported</option><option>Sensor-recorded</option></select></label><p>ESP32 readings are optional and do not affect your score.</p><p>AI assisted concept: {assisted ? 'Yes' : 'No'} · Iterations saved: {iterations.length}</p><button className="primary" onClick={submitChallenge}>Submit challenge entry</button></section>
          </div>
        </div>
      </section>}
      {tab === 'Leaderboard' && <section className="results-section"><FolioTitle title="Leaderboard" context="This browser">Originality counts for 40%, functionality 25%, material efficiency 20% and community usefulness 15%. Originality compares submission text in this browser. The other criteria use your submission checklist.</FolioTitle>
        <section className="challenge-panel"><h2>Object Remix · local rankings</h2><p>Challenge score uses originality 35, resourcefulness 25, buildability 20, community usefulness and prompt fit 15, visual coherence 5. Entries are saved only in this browser and are not global multiplayer.</p>{challengeEntries.length ? <ol>{[...challengeEntries].sort((a,b) => b.evaluation.total-a.evaluation.total).map(entry => <li key={entry.id}><strong>{entry.title}</strong> — {entry.evaluation.total}/100 · {entry.author} · {entry.buildStatus}{entry.assisted ? ' · AI assisted' : ' · independent'}{entry.measurement && <small> · {entry.measurementSource}: {entry.measurement}</small>}<small> · {entry.evaluation.originalityStatus === 'provisional' ? 'Originality provisional' : `${entry.evaluation.comparisonCount} local comparisons`}</small></li>)}</ol> : <p>No challenge entries submitted in this browser yet.</p>}</section>
        {entries.length === 0 ? <div className="empty results-empty"><h2>No inventions submitted</h2><button className="primary" onClick={() => navigate('Missions')}>Choose a mission <ArrowRight size={17}/></button></div> :
          <table className="record-table"><thead><tr><th scope="col">Rank</th><th scope="col">Invention</th><th scope="col">Score / 100</th></tr></thead><tbody>{[...entries].sort((a, b) => total(b.scores) - total(a.scores)).map((entry, index) => <tr key={entry.id}><td>{index + 1}</td><td><button className="result-link" onClick={() => setSelected(entry)}>{entry.title}</button><small>{entry.author} · {missions.find(item => item.id === entry.mission)?.title}</small></td><td>{total(entry.scores)}</td></tr>)}</tbody></table>}
        {selected && <article className="feedback"><div className="section-head"><h2>{selected.title}</h2><button className="outline" onClick={() => setSelected(null)}>Close</button></div><p>{selected.description}</p><p>{['Originality', 'Functionality', 'Material efficiency', 'Community usefulness'].map((label, index) => label + ' ' + selected.scores[index] + '%').join(' · ')}</p><Blueprint key={selected.id} text={selected.description.split('\n\n').slice(1).join('\n\n')}/></article>}
      </section>}
      {tab === 'Community' && <section className="results-section"><CommunityHub/></section>}
      {tab === 'Showcase Demo' && <section className="results-section"><DemoShowcase/></section>}
      {tab === 'Experimental Lab' && <Experiment/>}
      {status && <div className="status" role="status">{status}<button onClick={() => setStatus('')} aria-label="Dismiss message">×</button></div>}
    </main>
    <footer><div><strong>S-DART.</strong><span>The city we make</span><small>Built for Hack The Ridge · Oakville, Ontario</small></div></footer>
  </>
}

function HaltonChapter() {
  return <section className="halton-chapter" id="halton" aria-labelledby="halton-title">
    <header>
      <h2 id="halton-title">It starts in Halton.</h2>
      <p>From the streets around Oakville’s Towne Square to the banks of Sixteen Mile Creek, start with a place you know. Where could you make more shade, catch more rain, or give something a second use?</p>
    </header>
    <div className="halton-plates">
      <figure>
        <img src="/halton-creek.webp" loading="lazy" width="1540" height="1027" alt="Aerial photograph of Sixteen Mile Creek winding through Oakville toward Lake Ontario" />
        <figcaption><strong>Sixteen Mile Creek</strong><small>Photo by <a href="https://commons.wikimedia.org/wiki/File:Oakville_Sixteen_Mile_Creek_Aerial_(41040636952).jpg">formulanone</a> · Toned · <a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a></small></figcaption>
      </figure>
      <figure>
        <img src="/halton-square.webp" loading="lazy" width="900" height="600" alt="Downtown Oakville storefronts and the street clock at Towne Square" />
        <figcaption><strong>Towne Square</strong><small>Photo by <a href="https://commons.wikimedia.org/wiki/File:Oakville-Ontario-Downtown.JPG">Whpq</a> · Toned · <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a></small></figcaption>
      </figure>
    </div>
  </section>
}

function PrototypeStudy() {
  const [trace, setTrace] = useState(false)
  return <figure className="prototype-study" data-trace={trace}>
    <div className="study-image">
      <img src="/mission-shade.webp" loading="lazy" alt="Woodcut illustration of a folded cardboard canopy supported by salvaged wooden posts" />
      <svg viewBox="0 0 500 333" aria-hidden="true" className="study-trace">
        <path pathLength="1" d="M5 108 83 62 197 131 247 20 329 26 492 10 M5 108 50 178 108 110 197 131 248 22 M197 131 492 10 M7 258 287 310 430 258 M325 71 285 286 M302 84 285 286 M98 168 75 257 M177 174 185 242 M430 138 379 259"/>
        <circle cx="197" cy="131" r="4"/><circle cx="285" cy="286" r="4"/>
      </svg>
    </div>
    <figcaption><span>Concept illustration · Folded cardboard</span>
      <button type="button" className="outline trace-toggle" aria-pressed={trace} onClick={() => setTrace(!trace)}>Trace structure</button>
    </figcaption>
  </figure>
}

function FolioTitle({ title, context, children }: { title: string; context: string; children: React.ReactNode }) {
  return <header className="folio-title">
    <h1>{title}</h1><span>{context}</span>
    <p>{children}</p>
  </header>
}

function Blueprint({ text }: { text: string }) {
  const [step, setStep] = useState(0)
  const sections = text.split(/\n\s*\n|\n(?=\s*\d+[.)]\s)/).map(section => section.trim()).filter(Boolean)
  const index = Math.min(step, sections.length - 1)
  if (index < 0) return null
  return <section className="feedback" aria-label="Blueprint preview">
    <p aria-live="polite">{sections[index]}</p>
    <div className="actions">
      <button className="outline" disabled={index === 0} onClick={() => setStep(index - 1)}><ArrowLeft size={16}/> Previous</button>
      <button className="outline" disabled={index === sections.length - 1} onClick={() => setStep(index + 1)}>Next <ArrowRight size={16}/></button>
      <button className="outline" onClick={() => speak(sections[index])}><Volume2 size={16}/> Read aloud</button>
    </div>
    <small>{index + 1} of {sections.length}</small>
  </section>
}

function asDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}
function speak(value: string) {
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel()
    speechSynthesis.speak(new SpeechSynthesisUtterance(value))
  }
}
function dictate(onResult: (value: string) => void, onStatus: (value: string) => void) {
  type Recognition = { onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: () => void; start(): void }
  const browser = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
  const API = browser.SpeechRecognition || browser.webkitSpeechRecognition
  if (!API) { onStatus('Voice dictation is unavailable in this browser. You can type in Design notes.'); return }
  const recognition = new API()
  recognition.onresult = event => { onResult(event.results[0][0].transcript); onStatus('Dictation added.') }
  recognition.onerror = () => onStatus('Dictation failed. Check your microphone permission and try again.')
  try { recognition.start(); onStatus('Listening…') } catch { onStatus('Could not start dictation.') }
}

type SerialPort = { open(options: { baudRate: number }): Promise<void>; close(): Promise<void>; readable: ReadableStream<Uint8Array> }
function Experiment() {
  const [samples, setSamples] = useState<{ value: number; source: 'ESP32' | 'Manual' }[]>([])
  const [message, setMessage] = useState('')
  const [manual, setManual] = useState('')
  const [active, setActive] = useState(false)
  const reader = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null)
  useEffect(() => () => { void reader.current?.cancel().catch(() => {}) }, [])
  async function connect() {
    const serial = (navigator as Navigator & { serial?: { requestPort(): Promise<SerialPort> } }).serial
    if (!serial) { setMessage('This browser does not support Web Serial. Enter measurements by hand.'); return }
    setActive(true)
    let port: SerialPort | undefined
    let opened = false
    try {
      port = await serial.requestPort()
      await port.open({ baudRate: 115200 })
      opened = true
      reader.current = port.readable.getReader()
      setMessage('ESP32 connected.')
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const result = await reader.current.read()
        if (result.done) break
        const lines = (buffer + decoder.decode(result.value, { stream: true })).split('\n')
        buffer = (lines.pop() || '').slice(-256)
        const readings = lines.filter(line => line.trim() && Number.isFinite(Number(line))).map(line => ({ value: Number(line), source: 'ESP32' as const }))
        if (readings.length) setSamples(previous => [...previous, ...readings].slice(-200))
      }
      setMessage('ESP32 disconnected.')
    } catch { setMessage('The serial connection ended or could not open.') }
    finally {
      reader.current?.releaseLock()
      reader.current = null
      if (opened) await port?.close().catch(() => {})
      setActive(false)
    }
  }
  return <section className="experiment-section"><FolioTitle title="Experimental Lab" context="Optional hardware">Measure a baseline first. Change one thing about the prototype, then take another set of readings under the same conditions.</FolioTitle>
    <div className="observation-layout"><section className="instrument" aria-labelledby="capture-title"><h2 id="capture-title">Record a reading</h2><div className="actions"><button className="primary" disabled={active && !reader.current} onClick={() => active ? void reader.current?.cancel() : void connect()}>{active ? 'Disconnect ESP32' : 'Connect ESP32'}</button><button className="outline" onClick={() => setSamples([])}>Clear readings</button></div>
    <p role="status">{message}</p>
    <form className="actions" onSubmit={event => {
      event.preventDefault()
      if (!manual.trim() || !Number.isFinite(Number(manual))) return
      setSamples(previous => [...previous, { value: Number(manual), source: 'Manual' as const }].slice(-200))
      setManual('')
    }}><label>Manual reading<input type="number" step="any" value={manual} onChange={event => setManual(event.target.value)} required/></label><button className="outline">Add reading</button></form></section>
    <div className="measurement-sheet"><h2>Measurement log</h2>
      {samples.length ? <>
        {(['Manual', 'ESP32'] as const).map(source => {
          const values = samples.filter(sample => sample.source === source).map(sample => sample.value)
          return values.length > 0 && <p key={source}>{source} · {values.length} readings · Mean {(values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)} · Range {Math.min(...values)} to {Math.max(...values)}</p>
        })}
        <div className="table-scroll"><table className="record-table"><thead><tr><th scope="col">Reading</th><th scope="col">Source</th><th scope="col">Value</th></tr></thead><tbody>{samples.map((sample, index) => <tr key={index}><td>{index + 1}</td><td>{sample.source === 'ESP32' ? 'ESP32 · raw count' : 'Manual'}</td><td>{sample.value}</td></tr>)}</tbody></table></div>
      </> : <p>Add a reading by hand or connect an ESP32 to start the log.</p>}
    </div></div>
  </section>
}
