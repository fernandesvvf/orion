import { StateGraph, END, START } from '@langchain/langgraph'
import { z } from 'zod/v3'
import type { OpenRouterService } from '../services/openrouter.service.js'
import type { Neo4jService } from '../services/neo4j.service.js'
import type { MemoryService } from '../services/memory.service.js'
import type { PreferencesService } from '../services/preferences.service.js'
import { config } from '../config.js'
import { makeGuardrailsNode } from './nodes/guardrails.node.js'
import { blockedNode } from './nodes/blocked.node.js'
import { makePlannerNode } from './nodes/planner.node.js'
import { makeCypherNode } from './nodes/cypher.node.js'
import { makeExecutorNode } from './nodes/executor.node.js'
import { makeCorrectorNode } from './nodes/corrector.node.js'
import { makeSynthesizerNode } from './nodes/synthesizer.node.js'
import { makeExtractMemoryNode } from './nodes/extract-memory.node.js'
import { makeSavePreferencesNode } from './nodes/save-preferences.node.js'
import { makeSummarizationNode } from './nodes/summarization.node.js'
import { routeAfterGuardrails, routeAfterPlanner, makeRouteAfterExecution, routeAfterExtract, routeAfterSavePreferences } from './nodes/edge-conditions.js'

const AgentStateAnnotation = z.object({
  question: z.string().optional(),
  isBlocked: z.boolean().optional(),
  blockReason: z.string().optional(),
  queryPlan: z.array(z.string()).optional(),
  needsQuery: z.boolean().optional(),
  currentStep: z.number().optional(),
  cypherQuery: z.string().optional(),
  queryError: z.string().optional(),
  subResults: z.array(z.array(z.record(z.unknown()))).optional(),
  queryResults: z.array(z.record(z.unknown())).optional(),
  correctionAttempts: z.number().optional(),
  response: z.any().optional(),

  // MEM-04: Dual-memory fields
  userId: z.string().optional(),
  userContext: z.string().optional(),
  extractedPreferences: z.array(z.object({
    topic: z.string(),
    value: z.string(),
  })).optional(),
  needsSummarization: z.boolean().optional(),
  messageCount: z.number().optional(),
})

export type AgentState = z.infer<typeof AgentStateAnnotation>

export interface AgentDeps {
  guardrailsLlm: OpenRouterService
  plannerLlm: OpenRouterService
  cypherLlm: OpenRouterService
  synthesizerLlm: OpenRouterService
  extractMemoryLlm: OpenRouterService
  summarizationLlm: OpenRouterService
  neo4j: Neo4jService
  memoryService?: MemoryService
  preferencesService: PreferencesService
}

export function buildAgentGraph(deps: AgentDeps) {
  const { memoryService } = deps
  const compileOptions = memoryService?.checkpointer
    ? { checkpointer: memoryService.checkpointer }
    : {}
  const { guardrailsLlm, plannerLlm, cypherLlm, synthesizerLlm, extractMemoryLlm, summarizationLlm, neo4j, preferencesService } = deps

  return new StateGraph({ state: AgentStateAnnotation })
    .addNode('guardrails', makeGuardrailsNode(guardrailsLlm))
    .addNode('blocked', blockedNode)
    .addNode('planner', makePlannerNode(plannerLlm, config.agent.plannerMaxSteps))
    .addNode('cypher', makeCypherNode(cypherLlm, config.agent.cypherMaxHops))
    .addNode('executor', makeExecutorNode(neo4j))
    .addNode('corrector', makeCorrectorNode(cypherLlm, config.agent.cypherMaxHops))
    .addNode('synthesizer', makeSynthesizerNode(synthesizerLlm, config.agent.maxMessagesToSummarize))
    .addNode('extractMemory', makeExtractMemoryNode(extractMemoryLlm))
    .addNode('savePreferences', makeSavePreferencesNode(preferencesService))
    .addNode('summarize', makeSummarizationNode(summarizationLlm, preferencesService))
    .addEdge(START, 'guardrails')
    .addConditionalEdges('guardrails', (state: AgentState) => routeAfterGuardrails(state), {
      planner: 'planner',
      blocked: 'blocked',
    })
    .addEdge('blocked', END)
    .addConditionalEdges('planner', (state: AgentState) => routeAfterPlanner(state), {
      cypher: 'cypher',
      synthesizer: 'synthesizer',
    })
    .addEdge('cypher', 'executor')
    .addConditionalEdges('executor', (state: AgentState) => makeRouteAfterExecution(config.agent.cypherMaxRetries)(state), {
      corrector: 'corrector',
      cypher: 'cypher',
      synthesizer: 'synthesizer',
    })
    .addEdge('corrector', 'cypher')
    .addEdge('synthesizer', 'extractMemory')
    .addConditionalEdges('extractMemory', (state: AgentState) => routeAfterExtract(state), {
      savePreferences: 'savePreferences',
      summarize: 'summarize',
      end: END,
    })
    .addConditionalEdges('savePreferences', (state: AgentState) => routeAfterSavePreferences(state), {
      summarize: 'summarize',
      end: END,
    })
    .addEdge('summarize', END)
    .compile(compileOptions)
}
