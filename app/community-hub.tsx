'use client'

import { useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { getSupabaseClient } from '../lib/supabase/client'

type PublicSubmission = {
  id: string; title: string; description: string; display_name: string; prompt: string
  mission_id: string; creation_intent: string; build_status: string; assisted: boolean
  score_json: Record<string, unknown>; originality_provisional: boolean; created_at: string
}

let embeddingPipeline: Promise<any> | null = null
async function embedText(text: string) {
  embeddingPipeline ??= (async () => {
    const { pipeline } = await import('@huggingface/transformers')
    return pipeline('feature-extraction', 'Supabase/gte-small', { dtype: 'q8' })
  })()
  const extractor = await embeddingPipeline
  const vector = await extractor(text.slice(0, 4000), { pooling: 'mean', normalize: true })
  return Array.from(vector.data as Float32Array)
}

export function CommunityHub() {
  const supabase = getSupabaseClient()
  const [session, setSession] = useState<Session | null>(null)
  const [entries, setEntries] = useState<PublicSubmission[]>([])
  const [similar, setSimilar] = useState<any[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [mode, setMode] = useState<'login' | 'signup'>('signup')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [embeddingStatus, setEmbeddingStatus] = useState('')
  const [localIdeas, setLocalIdeas] = useState<any[]>([])
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    try { setLocalIdeas(JSON.parse(localStorage.getItem('sdart-challenge-entries') || '[]')) } catch {}
  }, [])

  async function refresh() {
    if (!supabase) return
    const [{ data }, { count }] = await Promise.all([
      supabase.from('challenge_submissions').select('id,title,description,display_name,prompt,mission_id,creation_intent,build_status,assisted,score_json,originality_provisional,created_at').order('created_at', { ascending: false }).limit(50),
      supabase.from('challenge_submissions').select('id', { count: 'exact', head: true }),
    ])
    if (data) setEntries(data as PublicSubmission[])
    setTotalCount(count || 0)
  }

  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    void refresh()
    return () => listener.subscription.unsubscribe()
  }, [supabase])

  async function prepareComparison(title: string, description: string, prompt: string) {
    if (!supabase) throw new Error('Connect Supabase before using the shared community pool.')
    setEmbeddingStatus('Loading the local semantic model… first use downloads it to this browser.')
    const embedding = await embedText(`${title}\n${prompt}\n${description}`)
    setEmbeddingStatus('Comparing this idea with shared submissions…')
    const { data, error } = await supabase.rpc('find_similar_submissions', { query_embedding: embedding, result_limit: 5 })
    if (error) throw error
    const matches = data || []
    setSimilar(matches)
    return { embedding, matches }
  }

  async function submit(form: HTMLFormElement) {
    if (!supabase || !session) return
    const values = new FormData(form)
    const title = String(values.get('title') || '').trim()
    const description = String(values.get('description') || '').trim()
    const prompt = String(values.get('prompt') || '').trim()
    const intent = String(values.get('intent') || 'Useful invention')
    if (title.length < 1 || description.length < 20) { setMessage('Add a title and at least 20 characters describing your own design.'); return }
    setBusy(true); setMessage('')
    try {
      const { embedding, matches } = await prepareComparison(title, description, prompt)
      const closest = matches[0]?.similarity || 0
      const displayName = String(session.user.user_metadata?.display_name || session.user.email?.split('@')[0] || 'Student').slice(0, 40)
      const { data: saved, error } = await supabase.from('challenge_submissions').insert({
        user_id: session.user.id, display_name: displayName, title, description, prompt,
        mission_id: String(values.get('mission') || 'free-build'), creation_intent: intent,
        build_status: String(values.get('build_status') || 'Proposed design'), assisted: values.get('assisted') === 'on',
        embedding, embedding_model: 'Supabase/gte-small',
      }).select('score_json,originality_provisional').single()
      if (error) throw error
      const savedPoints = saved?.score_json?.originalityPoints
      setMessage(saved?.originality_provisional ? 'Submitted. Rarity is provisional until the shared pool contains enough comparable ideas.' : `Submitted. Database rarity estimate: ${savedPoints}/35. Nearest model similarity is ${Math.round(closest * 100)} (a similarity score, not a probability).`)
      form.reset(); await refresh()
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not submit this idea.') }
    finally { setBusy(false); setEmbeddingStatus('') }
  }

  if (!supabase) return <section className="community-hub"><h2>Shared S-DART community</h2><p>Shared sign-up and submissions need Supabase project settings. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> after connecting a project.</p></section>

  return <section className="community-hub"><header><h2>Krillion community pool</h2><p>Sign up to share inventions and compare ideas across the community. Public entries are compared by meaning, not just by object labels. Images are not uploaded here.</p></header>
    {!session ? <form className="community-auth" onSubmit={async event => {
      event.preventDefault(); setBusy(true); setMessage('')
      const form = new FormData(event.currentTarget); const email = String(form.get('email')); const password = String(form.get('password')); const displayName = String(form.get('display_name'))
      const result = mode === 'signup' ? await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName }, emailRedirectTo: window.location.origin } }) : await supabase.auth.signInWithPassword({ email, password })
      setBusy(false)
      if (result.error) setMessage(result.error.message)
      else if (mode === 'signup' && !result.data.session) setMessage('Check your email to confirm your account, then sign in.')
      else setMessage('Signed in. You can submit an idea to the shared pool.')
    }}><h3>{mode === 'signup' ? 'Create a community account' : 'Sign in'}</h3>{mode === 'signup' && <label>Display name<input required name="display_name" maxLength={40} autoComplete="nickname" /></label>}<label>Email<input required name="email" type="email" autoComplete="email" /></label><label>Password<input required name="password" type="password" minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label><div className="actions"><button className="primary" disabled={busy}>{mode === 'signup' ? 'Sign up' : 'Sign in'}</button><button className="outline" type="button" onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}>{mode === 'signup' ? 'I already have an account' : 'Create an account'}</button></div></form> : <div><p>Signed in as <strong>{session.user.email}</strong>. <button className="outline" onClick={() => supabase.auth.signOut()}>Sign out</button></p><form ref={formRef} className="community-submit" onSubmit={event => { event.preventDefault(); void submit(event.currentTarget) }}><h3>Share your invention</h3>{localIdeas.length > 0 && <label>Import a saved local challenge<select defaultValue="" onChange={event => { const entry = localIdeas.find(item => item.id === event.target.value); const form = formRef.current; if (!entry || !form) return; (form.elements.namedItem('title') as HTMLInputElement).value = entry.title; (form.elements.namedItem('description') as HTMLTextAreaElement).value = [entry.notes, entry.blueprint && `Build guide:\n${entry.blueprint}`].filter(Boolean).join('\n\n'); (form.elements.namedItem('prompt') as HTMLInputElement).value = entry.prompt || ''; (form.elements.namedItem('mission') as HTMLInputElement).value = entry.mission || 'free-build'; (form.elements.namedItem('intent') as HTMLSelectElement).value = entry.creationIntent || 'Useful invention'; (form.elements.namedItem('build_status') as HTMLSelectElement).value = entry.buildStatus || 'Proposed design'; (form.elements.namedItem('assisted') as HTMLInputElement).checked = Boolean(entry.assisted) }}><option value="">Choose a saved local idea…</option>{localIdeas.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}<label>Invention title<input required name="title" maxLength={100} /></label><label>What did you make, and what makes the design useful or interesting?<textarea required name="description" minLength={20} maxLength={8000} rows={5} /></label><label>Niche prompt or community need<input name="prompt" maxLength={1000} /></label><label>Creation type<select name="intent"><option>Useful invention</option><option>Art or showcase piece</option><option>Something unexpected</option></select></label><label>Mission<input name="mission" maxLength={80} placeholder="e.g. urban heat, garden, free-build" /></label><label>Build status<select name="build_status"><option>Proposed design</option><option>Physical build completed</option></select></label><label className="check"><input type="checkbox" name="assisted" /> AI-assisted concept</label><p>Submitting makes your title, description, display name, and similarity vector visible to the community. Keep personal details out.</p><button className="primary" disabled={busy}>{busy ? 'Comparing and submitting…' : 'Submit to community pool'}</button></form></div>}
    {(message || embeddingStatus) && <p role="status" aria-live="polite">{embeddingStatus || message}</p>}
    {similar.length > 0 && <section><h3>Closest ideas in the shared pool</h3><ul>{similar.map(item => <li key={item.id}><strong>{item.title}</strong> · {Math.round(item.similarity * 100)}% semantic similarity — {item.display_name}</li>)}</ul></section>}
    <section className="community-feed"><h3>Shared submissions <small>{totalCount} total</small></h3>{entries.length ? <ol>{entries.map(item => <li key={item.id}><article><h4>{item.title}</h4><p>{item.description}</p><small>{item.display_name} · {item.creation_intent} · {item.build_status}{item.assisted ? ' · AI assisted' : ' · student-created'} · {item.originality_provisional ? 'provisional rarity' : `rarity estimate ${item.score_json.originalityPoints ?? '—'}/35`} · {new Date(item.created_at).toLocaleDateString()}</small></article></li>)}</ol> : <p>The shared pool is empty so far. Originality stays provisional until a few ideas are available.</p>}</section>
    <p className="community-limit">Semantic similarity comes from a small local text model. It is a comparison aid, not proof that an idea is original or rare.</p>
  </section>
}
