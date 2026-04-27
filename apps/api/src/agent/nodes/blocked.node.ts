import type { AgentState } from '../graph.js'
import type { AgentResponse } from '@orion/types'

// Stub — lógica real implementada em AGT-02
export function blockedNode(state: AgentState): Partial<AgentState> {
  const response: AgentResponse = {
    prose: state.blockReason ?? 'Não posso responder a esta pergunta.',
    chart: null,
    blocked: true,
    blockReason: state.blockReason,
    followUpQuestions: [],
  }
  return { response }
}
