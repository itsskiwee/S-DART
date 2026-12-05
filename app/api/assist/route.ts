import { validateChallengeRequest } from '../../challenge.mjs'
const prompts = {
  idea: 'Offer two uncommon but feasible starting directions for the community mission using the recovered materials in the user input. For each, identify a material property, an unusual use, and a quick test. If the photo is unclear, state that. Leave the design decisions to the student. Avoid hazardous manipulations.',
  scan: 'Identify visible discarded objects and likely materials. Mark uncertain guesses explicitly. Suggest reusable components, leaving design decisions to the user.',
  review: 'Review the user’s existing design. Highlight feasibility concerns, a simple measurement, and unsafe choices that require revision. Ask one question to help the user improve their own idea.',
  blueprint: 'Structure the user’s own design into material requirements, numbered assembly steps, and a prototype test. State which details require confirmation. Flag unsafe steps for revision and do not invent missing dimensions.',
  'challenge-evaluate': 'Evaluate the student’s own invention, not by replacing their authorship. Return ONLY JSON with keys feedback (string) and scores (object with originality, resourcefulness, buildability, usefulness, visualCoherence, each integer 0-100). Originality is assessed by the server against local actual submissions; do not estimate population rarity. Evaluate visual coherence from the submitted canvas image when available, otherwise state uncertainty. Never invent environmental impact statistics. This is not safety certification.',
}
export async function POST(request: Request) {
  let body
  try { body = await request.json() } catch { return Response.json({ error: 'Request must be valid JSON.' }, { status: 400 }) }
  const { mode, prompt, photo } = body
  if (mode === 'challenge-evaluate' && !validateChallengeRequest(body)) return Response.json({ error: 'Add a niche prompt and your own canvas design. Use smaller text or image.' }, { status: 400 })
  if (!(mode === 'idea' || mode === 'scan' || mode === 'review' || mode === 'blueprint' || mode === 'challenge-evaluate') || typeof prompt !== 'string' || prompt.length > 8000 || (photo && (typeof photo !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(photo) || photo.length > 6000000))) return Response.json({ error: 'Check the notes or use a smaller PNG, JPEG or WebP image.' }, { status: 400 })
  if (!process.env.OPENAI_API_KEY) return Response.json({ error: 'AI assistance requires OPENAI_API_KEY on the server. You can keep working manually.' }, { status: 503 })
  try {
    const result = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4.1-mini', max_completion_tokens: 900, messages: [
        { role: 'system', content: prompts[mode as keyof typeof prompts] },
        { role: 'user', content: [{ type: 'text', text: mode === 'challenge-evaluate' ? `${prompt}\n\nStudent's own design:\n${body.design}` : prompt }, ...(photo ? [{ type: 'image_url', image_url: { url: photo } }] : [])] },
      ] }),
      signal: AbortSignal.timeout(mode === 'idea' ? 7000 : 25000),
    })
    if (!result.ok) throw new Error('Request failed')
    const text = (await result.json()).choices[0].message.content
    if (mode === 'challenge-evaluate') {
      try {
        const parsed = JSON.parse(text.replace(/^```json\s*|```$/g, '').trim())
        for (const key of ['resourcefulness', 'buildability', 'usefulness', 'visualCoherence']) if (!Number.isFinite(parsed.scores?.[key])) throw new Error('Invalid score')
        parsed.scores.originality = 50
        return Response.json(parsed)
      } catch { return Response.json({ error: 'The evaluation response was incomplete. Try again.' }, { status: 502 }) }
    }
    return Response.json({ text })
  } catch {
    return Response.json({ error: 'AI assistance is temporarily unavailable. Try again in a moment.' }, { status: 502 })
  }
}
