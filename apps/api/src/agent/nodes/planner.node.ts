import type { OpenRouterService } from '../../services/openrouter.service.js'
import type { AgentState } from '../graph.js'
import { logger } from '../../utils/logger.js'
import {
  makePlannerOutputSchema,
  getPlannerSystemPrompt,
  getPlannerUserPrompt,
} from '../../prompts/v1/planner.prompt.js'

export function makePlannerNode(llm: OpenRouterService, maxSteps: number) {
  const PlannerOutputSchema = makePlannerOutputSchema(maxSteps)

  return async function plannerNode(state: AgentState): Promise<Partial<AgentState>> {
    try {
      const result = await llm.generateStructured(
        getPlannerSystemPrompt(maxSteps, state.userContext),
        getPlannerUserPrompt(state.question ?? '', maxSteps),
        PlannerOutputSchema,
      )

      if (!result.success) {
        logger.warn({ question: state.question, error: result.error }, 'planner LLM falhou — usando pergunta original como plano')
        return { queryPlan: [state.question ?? ''], currentStep: 0, needsQuery: true }
      }

      logger.info({ question: state.question, plan: result.data.plan, needsQuery: result.data.needsQuery }, 'planner gerou plano')
      return { queryPlan: result.data.plan, currentStep: 0, needsQuery: result.data.needsQuery }
    } catch (err) {
      logger.error({ err, question: state.question }, 'planner lançou exceção — usando pergunta original como plano')
      return { queryPlan: [state.question ?? ''], currentStep: 0, needsQuery: true }
    }
  }
}
