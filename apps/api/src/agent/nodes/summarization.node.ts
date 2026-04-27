import type { OpenRouterService } from '../../services/openrouter.service.js'
import type { PreferencesService } from '../../services/preferences.service.js'
import type { AgentState } from '../graph.js'
import { logger } from '../../utils/logger.js'
import {
  SummarizationOutputSchema,
  getSummarizationSystemPrompt,
  getSummarizationUserPrompt,
} from '../../prompts/v1/summarization.prompt.js'

export function makeSummarizationNode(
  llm: OpenRouterService,
  preferencesService: PreferencesService,
) {
  return async function summarizationNode(state: AgentState): Promise<Partial<AgentState>> {
    if (!state.needsSummarization) {
      return { needsSummarization: false }
    }

    const question = state.question ?? ''
    const responseProse = (state.response?.prose as string | undefined) ?? ''
    const userId = state.userId

    try {
      const result = await llm.generateStructured(
        getSummarizationSystemPrompt(),
        getSummarizationUserPrompt(question, responseProse),
        SummarizationOutputSchema,
      )

      if (!result.success) {
        logger.warn({ error: result.error }, 'summarize: LLM falhou — não bloqueando')
        return { needsSummarization: false }
      }

      if (userId) {
        try {
          await preferencesService.upsertMemory(userId, 'conversation_summary', result.data.summary)
          logger.info({ summaryLength: result.data.summary.length }, 'summarize: resumo salvo')
        } catch (err) {
          logger.error({ err, userId }, 'summarize: erro ao salvar resumo — não bloqueando')
        }
      }

      return { needsSummarization: false }
    } catch (err) {
      logger.error({ err }, 'summarize: exceção — não bloqueando')
      return { needsSummarization: false }
    }
  }
}