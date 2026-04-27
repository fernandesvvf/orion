import { config } from '../config.js'

const resp = await fetch(`${config.openrouter.baseUrl}/models`, {
  headers: { 'Authorization': `Bearer ${config.openrouter.apiKey}` },
})

const { data } = await resp.json() as { data: { id: string; pricing: { prompt: string } }[] }

// Filtra gratuitos (pricing.prompt === "0")
const free = data.filter(m => m.pricing?.prompt === '0').map(m => m.id).sort()

console.log(`\n${free.length} modelos gratuitos disponíveis:\n`)
free.forEach(id => console.log(' -', id))
