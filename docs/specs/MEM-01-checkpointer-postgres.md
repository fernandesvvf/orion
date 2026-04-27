---
id: MEM-01
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: AUTH-01
---

# MEM-01 — Short-term Memory: LangGraph Checkpointer PostgreSQL

## Contexto
O agente atual é stateless (uma instância por request). Com o checkpointer, o LangGraph persiste automaticamente o estado completo do grafo (mensagens + campos do AgentState) no PostgreSQL a cada step, indexado por `thread_id`. Ao receber uma nova pergunta na mesma conversa, o grafo retoma exatamente do ponto anterior — sem recarregar histórico manual.

`thread_id` = `conversationId` do Prisma. A correlação garante que histórico de mensagens (Prisma) e estado do grafo (checkpointer) são consistentes.

## Critérios de aceite
- [ ] CA-01: `MemoryService` instancia `PostgresSaver` com a mesma `DATABASE_URL` do Prisma
- [ ] CA-02: `checkpointer.setup()` chamado uma vez no startup — cria tabelas internas do LangGraph
- [ ] CA-03: `buildAgent()` em `factory.ts` recebe `MemoryService` e compila o grafo com `{ checkpointer }`
- [ ] CA-04: `query.service.ts` passa `{ configurable: { thread_id: conversationId } }` no `agent.invoke()`
- [ ] CA-05: Segunda pergunta na mesma conversa recebe histórico de mensagens sem código adicional
- [ ] CA-06: `MemoryService` é singleton — instanciado uma vez no startup, não por request
- [ ] CA-07: `apps/api/package.json` inclui `@langchain/langgraph-checkpoint-postgres`

## Contrato técnico

```typescript
// apps/api/src/services/memory.service.ts
import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres'

export type MemoryService = { checkpointer: PostgresSaver }

export async function createMemoryService(): Promise<MemoryService> {
  const checkpointer = PostgresSaver.fromConnString(config.memory.dbUri)
  await checkpointer.setup()
  return { checkpointer }
}
```

**factory.ts — compilação com checkpointer:**
```typescript
export async function buildAgent(): Promise<{ graph: CompiledGraph; memoryService: MemoryService }> {
  const memoryService = await createMemoryService()
  // ...deps...
  const graph = buildAgentGraph({ ...deps, memoryService })
  return { graph, memoryService }
}
```

**query.service.ts — invocação:**
```typescript
await agent.invoke(
  { question, userId: request.user.userId },
  { configurable: { thread_id: activeConversationId } }
)
```

**Config nova:**
```typescript
// config.ts
memory: {
  dbUri: process.env.DATABASE_URL  // mesmo banco do Prisma
}
```

## Fora do escopo
- Limpeza de checkpoints antigos (TTL)
- Checkpointer separado por ambiente
- Checkpointer in-memory para testes (adicionar em QA)
