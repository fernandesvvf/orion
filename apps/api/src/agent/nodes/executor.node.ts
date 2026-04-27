import type { AgentState } from '../graph.js'
import type { Neo4jService } from '../../services/neo4j.service.js'
import { logger } from '../../utils/logger.js'

function consolidateResults(
  subResults: Record<string, unknown>[][],
  nextStep: number,
  totalSteps: number,
): Partial<AgentState> {
  const base: Partial<AgentState> = { subResults, currentStep: nextStep, queryError: undefined }
  return nextStep >= totalSteps ? { ...base, queryResults: subResults.flat() } : base
}

export function makeExecutorNode(neo4j: Neo4jService) {
  return async function executorNode(state: AgentState): Promise<Partial<AgentState>> {
    try {
      const rawResult = await neo4j.runQuery(state.cypherQuery ?? '')
      const stepResult = structuredClone(rawResult)

      const subResults = state.subResults ?? []
      const currentStep = state.currentStep ?? 0
      const totalSteps = state.queryPlan?.length ?? 0

      logger.info(
        { step: currentStep, total: totalSteps, rows: stepResult.length },
        'executor: query executada',
      )

      return consolidateResults(
        [...subResults, stepResult],
        currentStep + 1,
        totalSteps,
      )
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err)
      logger.warn({ step: state.currentStep, query: state.cypherQuery, error: errorMessage }, 'executor: erro na query')
      return { queryError: errorMessage }
    }
  }
}
