import { buildAgent } from '../agent/factory.js'
import { config } from '../config.js'

console.log('Chave OpenRouter (primeiros 20 chars):', config.openrouter.apiKey.slice(0, 20))
console.log('Modelos:', config.models)

const agent = buildAgent()

console.log('\nInvocando agente...')
const result = await agent.invoke({ question: 'Qual regiao teve maior receita em 2025?' })

console.log('\n=== RESULTADO ===')
console.log('isBlocked:', result.isBlocked)
console.log('blockReason:', result.blockReason)
console.log('queryPlan:', result.queryPlan)
console.log('cypherQuery:', result.cypherQuery)
console.log('queryError:', result.queryError)
console.log('queryResults (count):', result.queryResults?.length)
console.log('response:', JSON.stringify(result.response, null, 2))
