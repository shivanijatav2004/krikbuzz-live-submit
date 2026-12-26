// Returns null on any failure, so the live feed never depends on the LLM.
export async function llm(system, user) {
  if (!process.env.GROQ_API_KEY) return null;
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', signal: AbortSignal.timeout(4000),
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.LLM_MODEL || 'openai/gpt-oss-20b', reasoning_effort: 'low', max_completion_tokens: 300,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }] })
    });
    return r.ok ? (await r.json()).choices[0].message.content?.trim() || null : null;
  } catch { return null; }
}
