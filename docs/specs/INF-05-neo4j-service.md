---
id: INF-05
tipo: Infra
prioridade: Alta
status: Pendente
depende_de: INF-03, INF-04
---

# INF-05 — Neo4j Service Singleton + Health Check

## Contexto
O agente LangGraph precisa de um cliente Neo4j disponível em toda a aplicação sem reconectar a cada request. O health check valida PostgreSQL + Neo4j em um único endpoint `GET /health`, padrão de mercado para monitoramento e deploy.

## Critérios de aceite
- [ ] CA-01: `neo4j.service.ts` exporta um singleton do driver — uma única conexão reutilizada em toda a aplicação
- [ ] CA-02: Driver inicializado com as credenciais do `config.ts` (sem hardcode)
- [ ] CA-03: `GET /health` retorna `{ status: "ok" | "degraded", postgres: boolean, neo4j: boolean }`
- [ ] CA-04: Se qualquer banco estiver indisponível → `status: "degraded"`, HTTP 200 (não 500 — para não derrubar health checks de load balancer)
- [ ] CA-05: Driver Neo4j fecha conexão graciosamente quando o processo Fastify encerra (`onClose` hook)
- [ ] CA-06: Erro de conexão logado com contexto — nunca silencioso

## Contrato técnico

```typescript
// apps/api/src/services/neo4j.service.ts
export const neo4jDriver = neo4j.driver(uri, neo4j.auth.basic(user, password))
export async function runQuery(cypher: string, params: Record<string, unknown>): Promise<Record<string, unknown>[]>

// GET /health — response
interface HealthResponse {
  status: 'ok' | 'degraded'
  postgres: boolean
  neo4j: boolean
}
```

- **Input:** `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD` do `config.ts`
- **Output:** singleton exportado, rota `/health` registrada no Fastify

## Fora do escopo
- Métricas de latência de conexão
- Número de conexões ativas
- Reconexão automática com retry (o driver Neo4j já faz isso internamente)
