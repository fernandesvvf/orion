---
id: AGT-01
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: INF-05
---

# AGT-01 — Grafo LangGraph + Factory

## Contexto
Define a estrutura base do agente: estado (`AgentState`), montagem do grafo com todos os nós e edges, e o `factory.ts` como único ponto de instanciação. O agente é stateless — uma instância por request, sem checkpointer. O histórico fica no Prisma (já implementado no INF-04).

## Critérios de aceite
- [ ] CA-01: `AgentState` definido com todos os campos necessários para o fluxo completo
- [ ] CA-02: `buildAgent()` em `factory.ts` instancia o grafo completo com todos os nós conectados
- [ ] CA-03: Edges condicionais implementados como funções puras em `edge-conditions.ts`
- [ ] CA-04: Grafo compila sem erros de TypeScript (`turbo typecheck`)
- [ ] CA-05: Nós implementados como stubs que retornam `Partial<AgentState>` — lógica real vem nos AGT-02 a AGT-07
- [ ] CA-06: `factory.ts` é o único arquivo que importa e conecta os nós — nenhum nó conhece os outros

## Contrato técnico

**Grafo:**
```
START → guardrailsNode → [routeAfterGuardrails]
  ├── blocked → blockedNode → END
  └── planner → plannerNode → cypherNode → executorNode → [routeAfterExecution]
                                               ├── corrector → correctorNode → cypherNode
                                               └── synthesizer → synthesizerNode → END
```

**Estado:**
```typescript
interface AgentState {
  question: string
  isBlocked: boolean
  blockReason?: string
  queryPlan: string[]
  cypherQuery: string
  queryError?: string
  queryResults: Record<string, unknown>[]
  correctionAttempts: number
  response: AgentResponse | null
}
```

**Edge conditions (funções puras):**
```typescript
routeAfterGuardrails(state): 'planner' | 'blocked'
routeAfterExecution(state): 'corrector' | 'synthesizer'
```

- **Input:** `question: string` (pergunta do usuário)
- **Output:** `AgentResponse` (prose + chart + blocked)
- **Arquivo principal:** `apps/api/src/agent/factory.ts`

## Fora do escopo
- Lógica real de cada nó (AGT-02 a AGT-07)
- Checkpointer / memória entre sessões
- Multi-agent (um único grafo linear)
