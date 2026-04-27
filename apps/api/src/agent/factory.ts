import { OpenRouterService } from '../services/openrouter.service.js'
import { Neo4jService } from '../services/neo4j.service.js'
import { createMemoryService } from '../services/memory.service.js'
import { PreferencesService } from '../services/preferences.service.js'
import { prisma } from '../utils/prisma.js'
import { config } from '../config.js'
import { buildAgentGraph } from './graph.js'

// Versão assíncrona com checkpointer — usada em produção pelo server.ts
export async function buildAgent() {
  const memoryService = await createMemoryService()
  const preferencesService = new PreferencesService(prisma)

  const deps = {
    guardrailsLlm: new OpenRouterService(config.models.guardrails),
    plannerLlm: new OpenRouterService(config.models.planner),
    cypherLlm: new OpenRouterService(config.models.cypher),
    synthesizerLlm: new OpenRouterService(config.models.synthesizer),
    extractMemoryLlm: new OpenRouterService(config.models.extractMemory),
    summarizationLlm: new OpenRouterService(config.models.summarization),
    neo4j: new Neo4jService(),
    memoryService,
    preferencesService,
  }

  const graph = buildAgentGraph(deps)
  return { graph, memoryService }
}

// Export síncrono para LangSmith Studio (sem checkpointer)
const _graph = buildAgentGraph({
  guardrailsLlm: new OpenRouterService(config.models.guardrails),
  plannerLlm: new OpenRouterService(config.models.planner),
  cypherLlm: new OpenRouterService(config.models.cypher),
  synthesizerLlm: new OpenRouterService(config.models.synthesizer),
  extractMemoryLlm: new OpenRouterService(config.models.extractMemory),
  summarizationLlm: new OpenRouterService(config.models.summarization),
  neo4j: new Neo4jService(),
  preferencesService: new PreferencesService(prisma),
})

export const graph = _graph
export default graph
