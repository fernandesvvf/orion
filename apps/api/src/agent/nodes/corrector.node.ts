import type { OpenRouterService } from '../../services/openrouter.service.js'
import type { AgentState } from '../graph.js'
import { logger } from '../../utils/logger.js'
import {
  CorrectorOutputSchema,
  getCorrectorSystemPrompt,
  getCorrectorUserPrompt,
} from '../../prompts/v1/corrector.prompt.js'

export function makeCorrectorNode(llm: OpenRouterService, maxHops: number) {
  return async function correctorNode(state: AgentState): Promise<Partial<AgentState>> {
    const attempt = (state.correctionAttempts ?? 0) + 1

    try {
      const result = await llm.generateStructured(
        getCorrectorSystemPrompt(maxHops),
        getCorrectorUserPrompt(state.cypherQuery ?? '', state.queryError ?? ''),
        CorrectorOutputSchema,
      )

      if (!result.success) {
        logger.warn(
          { attempt, query: state.cypherQuery, error: result.error },
          'corrector LLM falhou — mantendo query original e erro',
        )
        return { correctionAttempts: attempt }
      }

      logger.info(
        { attempt, original: state.cypherQuery, corrected: result.data.query },
        'corrector: query corrigida',
      )
      return { cypherQuery: result.data.query, correctionAttempts: attempt, queryError: undefined }
    } catch (err) {
      logger.error({ err, attempt, query: state.cypherQuery }, 'corrector lançou exceção — mantendo query original e erro')
      return { correctionAttempts: attempt }
    }
  }
}
