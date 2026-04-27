import type { OpenRouterService } from '../../services/openrouter.service.js'
import type { AgentState } from '../graph.js'
import { logger } from '../../utils/logger.js'
import {
  SynthesizerOutputSchema,
  getSynthesizerSystemPrompt,
  getSynthesizerUserPrompt,
  buildSynthesizerResponse,
  buildSynthesizerErrorResponse,
} from '../../prompts/v1/synthesizer.prompt.js'

export function makeSynthesizerNode(llm: OpenRouterService, maxMessagesToSummarize?: number) {
  return async function synthesizerNode(state: AgentState): Promise<Partial<AgentState>> {
    try {
      const result = await llm.generateStructured(
        getSynthesizerSystemPrompt(),
        getSynthesizerUserPrompt(
          state.question ?? '',
          state.queryResults ?? [],
          state.queryError,
          state.userContext, // MEM: contexto do usuário para follow-ups personalizadas
        ),
        SynthesizerOutputSchema,
      )

      if (!result.success) {
        logger.warn({ question: state.question, error: result.error }, 'synthesizer LLM falhou')
        return { response: buildSynthesizerErrorResponse() }
      }

      logger.info(
        { question: state.question, chartType: result.data.chartType, rows: (state.queryResults ?? []).length },
        'synthesizer: resposta gerada',
      )

      // MEM-08: Detecta se precisa sumarizar baseado no messageCount
      const needsSummarization = (state.messageCount ?? 0) >= (maxMessagesToSummarize ?? 6)

      return { response: buildSynthesizerResponse(result.data), needsSummarization }
    } catch (err) {
      logger.error({ err, question: state.question }, 'synthesizer lançou exceção')
      return { response: buildSynthesizerErrorResponse() }
    }
  }
}
