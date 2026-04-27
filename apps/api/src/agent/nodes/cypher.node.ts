import type { OpenRouterService } from '../../services/openrouter.service.js'
import type { AgentState } from '../graph.js'
import { logger } from '../../utils/logger.js'
import {
  CypherOutputSchema,
  getCypherSystemPrompt,
  getCypherUserPrompt,
} from '../../prompts/v1/cypher.prompt.js'

export function makeCypherNode(llm: OpenRouterService, maxHops: number) {
  return async function cypherNode(state: AgentState): Promise<Partial<AgentState>> {
    const subQuestion = (state.queryPlan ?? [])[state.currentStep ?? 0] ?? ''

    try {
      const result = await llm.generateStructured(
        getCypherSystemPrompt(maxHops),
        getCypherUserPrompt(subQuestion, state.queryError),
        CypherOutputSchema,
      )

      if (!result.success) {
        logger.warn({ subQuestion, step: state.currentStep, error: result.error }, 'cypher LLM falhou')
        return { queryError: `Falha ao gerar Cypher: ${result.error}` }
      }

      logger.info({ subQuestion, step: state.currentStep, query: result.data.query }, 'cypher gerado')
      return { cypherQuery: result.data.query, queryError: undefined }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err)
      logger.error({ err, subQuestion, step: state.currentStep }, 'cypher lançou exceção')
      return { queryError: `Exceção ao gerar Cypher: ${errorMessage}` }
    }
  }
}
