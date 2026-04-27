---
id: MEM-04
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: MEM-01, MEM-03
---

# MEM-04 — AgentState: Evolução para Dual-Memory

## Contexto
`AgentState` atual não tem identidade de usuário nem campos de memória. Esta evolução adiciona os campos necessários para que o agente (1) saiba quem está perguntando, (2) carregue contexto long-term do usuário, (3) extraia preferências durante a conversa, e (4) saiba quando comprimir o histórico.

## Critérios de aceite
- [ ] CA-01: `userId` adicionado ao estado — string opcional (preenchido pelo `query.service.ts` via `request.user.userId`)
- [ ] CA-02: `userContext` adicionado — string opcional, injetada no system prompt pelo planner e guardrails
- [ ] CA-03: `extractedPreferences` adicionado — `Array<{ topic: string; value: string }>` opcional
- [ ] CA-04: `needsSummarization` adicionado — boolean, `true` quando número de mensagens ≥ `MAX_MESSAGES_TO_SUMMARIZE`
- [ ] CA-05: Schema Zod atualizado em `graph.ts`
- [ ] CA-06: `AgentDeps` em `graph.ts` inclui `preferencesService: PreferencesService`
- [ ] CA-07: `turbo typecheck` sem erros após evolução do estado
- [ ] CA-08: Nós existentes (guardrails, planner, cypher, executor, corrector, synthesizer) recebem estado estendido sem quebrar

## Contrato técnico

**AgentState atualizado:**
```typescript
const AgentStateAnnotation = z.object({
  // Campos existentes
  question: z.string(),
  isBlocked: z.boolean().optional(),
  blockReason: z.string().optional(),
  needsQuery: z.boolean().optional(),          // AGT-08
  queryPlan: z.array(z.string()).optional(),
  cypherQuery: z.string().optional(),
  queryError: z.string().optional(),
  queryResults: z.array(z.record(z.unknown())).optional(),
  correctionAttempts: z.number().optional(),
  response: AgentResponseSchema.nullable().optional(),

  // Campos novos — dual-memory
  userId: z.string().optional(),
  userContext: z.string().optional(),
  extractedPreferences: z.array(z.object({
    topic: z.string(),
    value: z.string(),
  })).optional(),
  needsSummarization: z.boolean().optional(),
})
```

**AgentDeps atualizado:**
```typescript
export interface AgentDeps {
  guardrailsLlm: OpenRouterService
  plannerLlm: OpenRouterService
  cypherLlm: OpenRouterService
  correctorLlm: OpenRouterService
  synthesizerLlm: OpenRouterService
  preferencesService: PreferencesService    // novo
  memoryService: MemoryService              // novo (MEM-01)
}
```

**query.service.ts — campos passados no invoke:**
```typescript
await agent.invoke(
  { question, userId: request.user.userId },
  { configurable: { thread_id: activeConversationId } }
)
```

## Fora do escopo
- Campos `messages` (array de HumanMessage/AIMessage) — adicionados somente se necessário para o checkpointer
- Campos de multi-agent
