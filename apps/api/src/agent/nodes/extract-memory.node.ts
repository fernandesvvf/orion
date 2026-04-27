import type { OpenRouterService } from '../../services/openrouter.service.js'
import type { AgentState } from '../graph.js'
import { logger } from '../../utils/logger.js'
import {
  ExtractMemoryOutputSchema,
  getExtractMemorySystemPrompt,
  getExtractMemoryUserPrompt,
} from '../../prompts/v1/extract-memory.prompt.js'

export function makeExtractMemoryNode(llm: OpenRouterService) {
  return async function extractMemoryNode(state: AgentState): Promise<Partial<AgentState>> {
    const question = state.question ?? ''
    const responseProse = (state.response?.prose as string | undefined) ?? ''

    try {
      const result = await llm.generateStructured(
        getExtractMemorySystemPrompt(),
        getExtractMemoryUserPrompt(question, responseProse),
        ExtractMemoryOutputSchema,
      )

      if (!result.success) {
        logger.warn({ question, error: result.error }, 'extractMemory: LLM falhou')
        return { extractedPreferences: [] }
      }

      logger.info(
        { preferencesCount: result.data.extractedPreferences.length },
        'extractMemory: preferências extraídas',
      )

      return { extractedPreferences: result.data.extractedPreferences }
    } catch (err) {
      logger.error({ err, question }, 'extractMemory: exceção')
      return { extractedPreferences: [] }
    }
  }
}