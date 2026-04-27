import { OpenRouterService } from '../services/openrouter.service.js'
import { GuardrailsOutputSchema, getGuardrailsSystemPrompt, getGuardrailsUserPrompt } from '../prompts/v1/guardrails.prompt.js'
import { config } from '../config.js'

const llm = new OpenRouterService(config.models.guardrails)

console.log('Testando modelo:', config.models.guardrails)

const result = await llm.generateStructured(
  getGuardrailsSystemPrompt(),
  getGuardrailsUserPrompt('Qual região teve maior receita em 2025?'),
  GuardrailsOutputSchema,
)

console.log('Resultado:', JSON.stringify(result, null, 2))
