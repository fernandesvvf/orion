import { config } from '../config.js'

const MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'google/gemma-3-27b-it:free',
  'nousresearch/hermes-3-llama-3.1-405b:free',
  'nvidia/nemotron-3-super-120b-a12b:free',
  'qwen/qwen3-next-80b-a3b-instruct:free',
]

for (const model of MODELS) {
  const start = Date.now()
  try {
    const resp = await fetch(`${config.openrouter.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.openrouter.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': config.openrouter.httpReferer,
        'X-Title': config.openrouter.xTitle,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: 'Reply with just the word OK.' }],
        max_tokens: 5,
      }),
    })

    const json = await resp.json() as { choices?: { message: { content: string } }[], error?: { message: string, code: number } }
    const ms = Date.now() - start
    if (json.error) {
      console.log(`❌ ${model} [${ms}ms]: ${json.error.code} — ${json.error.message.slice(0, 80)}`)
    } else {
      console.log(`✅ ${model} [${ms}ms]: ${json.choices?.[0]?.message?.content?.trim()}`)
    }
  } catch (e) {
    console.log(`💥 ${model}: ${e}`)
  }
}
