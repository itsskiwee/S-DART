const prompts = {
  idea: 'Offer two uncommon but feasible starting directions for the community mission using the recovered materials in the user input. For each, identify a material property, an unusual use, and a quick test. If the photo is unclear, state that. Leave the design decisions to the student. Avoid hazardous manipulations.',
  scan: 'Identify visible discarded objects and likely materials. Mark uncertain guesses explicitly. Suggest reusable components, leaving design decisions to the user.',
  review: 'Review the user’s existing design. Highlight feasibility concerns, a simple measurement, and unsafe choices that require revision. Ask one question to help the user improve their own idea.',
  blueprint: 'Structure the user’s own design into material requirements, numbered assembly steps, and a prototype test. State which details require confirmation. Flag unsafe steps for revision and do not invent missing dimensions.',
}
export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) return Response.json({ error: 'AI assistance requires OPENAI_API_KEY on the server. You can keep working manually.' }, { status: 503 })
  const { mode, prompt, photo } = await request.json()
  if (!(mode === 'idea' || mode === 'scan' || mode === 'review' || mode === 'blueprint') || typeof prompt !== 'string' || prompt.length > 8000 || (photo && (typeof photo !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(photo) || photo.length > 6000000))) return Response.json({ error: 'Check the notes or use a smaller PNG, JPEG or WebP image.' }, { status: 400 })
  try {
    const result = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4.1-mini', max_completion_tokens: 900, messages: [
        { role: 'system', content: prompts[mode as keyof typeof prompts] },
        { role: 'user', content: [{ type: 'text', text: prompt }, ...(photo ? [{ type: 'image_url', image_url: { url: photo } }] : [])] },
      ] }),
      signal: AbortSignal.timeout(mode === 'idea' ? 7000 : 25000),
    })
    if (!result.ok) throw new Error('Request failed')
    return Response.json({ text: (await result.json()).choices[0].message.content })
  } catch {
    return Response.json({ error: 'AI assistance is temporarily unavailable. Try again in a moment.' }, { status: 502 })
  }
}
