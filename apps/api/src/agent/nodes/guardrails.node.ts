import type { OpenRouterService } from '../../services/openrouter.service.js'
import type { AgentState } from '../graph.js'
import { logger } from '../../utils/logger.js'
import {
  GuardrailsOutputSchema,
  getGuardrailsSystemPrompt,
  getGuardrailsUserPrompt,
} from '../../prompts/v1/guardrails.prompt.js'

export function makeGuardrailsNode(llm: OpenRouterService) {
  return async function guardrailsNode(state: AgentState): Promise<Partial<AgentState>> {
    logger.info({ question: state.question, questionType: typeof state.question }, 'guardrails: estado recebido')
    try {
      const result = await llm.generateStructured(
        getGuardrailsSystemPrompt(state.userContext),
        getGuardrailsUserPrompt(state.question ?? ''),
        GuardrailsOutputSchema,
      )

      if (!result.success) {
        // Fail-safe: falha do LLM = bloquear
        logger.warn({ question: state.question, error: result.error }, 'guardrails LLM falhou — bloqueando por padrão')
        return { isBlocked: true, blockReason: 'Não foi possível validar a pergunta. Tente novamente.' }
      }

      if (!result.data.safe) {
        logger.warn({ question: state.question, reason: result.data.reason }, 'guardrails bloqueou pergunta')
        return { isBlocked: true, blockReason: result.data.reason }
      }

      return { isBlocked: false }
    } catch (err) {
      // Fail-safe: qualquer exceção = bloquear
      logger.error({ err, question: state.question }, 'guardrails lançou exceção — bloqueando por padrão')
      return { isBlocked: true, blockReason: 'Não foi possível validar a pergunta. Tente novamente.' }
    }
  }
}
