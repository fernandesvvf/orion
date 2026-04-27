import type { AgentState } from '../graph.js'

export function routeAfterGuardrails(state: AgentState): 'planner' | 'blocked' {
  return state.isBlocked ? 'blocked' : 'planner'
}

export function routeAfterPlanner(state: AgentState): 'cypher' | 'synthesizer' {
  return state.needsQuery === false ? 'synthesizer' : 'cypher'
}

export function makeRouteAfterExecution(maxRetries: number) {
  return function routeAfterExecution(state: AgentState): 'corrector' | 'cypher' | 'synthesizer' {
    if (state.queryError && (state.correctionAttempts ?? 0) < maxRetries) {
      return 'corrector'
    }
    if (!state.queryError && (state.currentStep ?? 0) < (state.queryPlan ?? []).length) {
      return 'cypher'
    }
    return 'synthesizer'
  }
}

export function routeAfterExtract(state: AgentState): 'savePreferences' | 'summarize' | 'end' {
  if (state.extractedPreferences && state.extractedPreferences.length > 0) return 'savePreferences'
  if (state.needsSummarization) return 'summarize'
  return 'end'
}

export function routeAfterSavePreferences(state: AgentState): 'summarize' | 'end' {
  return state.needsSummarization ? 'summarize' : 'end'
}