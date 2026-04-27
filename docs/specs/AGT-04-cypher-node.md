---
id: AGT-04
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: AGT-03
---

# AGT-04 — Nó Cypher Generator

## Contexto
Gera uma query Cypher para a sub-pergunta atual (`queryPlan[currentStep]`). O loop é controlado pelo `executorNode` — o `cypherNode` sempre processa apenas o step atual. O prompt inclui o schema completo do grafo de vendas.

## Critérios de aceite
- [ ] CA-01: Gera Cypher para `state.queryPlan[state.currentStep]`
- [ ] CA-02: Prompt inclui schema completo do grafo (nós, propriedades, relacionamentos)
- [ ] CA-03: Cypher retornado é texto puro — sem markdown, sem blocos de código
- [ ] CA-04: Output validado com Zod: `{ query: z.string().min(1) }`
- [ ] CA-05: Segue regras críticas: `elementId()`, aliases obrigatórios, sem objetos aninhados, máx 3 hops
- [ ] CA-06: Quando em modo de correção (`correctionAttempts > 0`), recebe o erro anterior para contexto

## Contrato técnico
- **Input:** `state.queryPlan`, `state.currentStep`, `state.queryError` (se correção)
- **Output:** `{ cypherQuery: string }`
- **Modelo:** `config.models.cypher` (Sonnet)
- **Prompt:** `prompts/v1/cypher.prompt.ts`
- **Schema Zod:** `{ query: z.string().min(1) }`

## Estado adicionado ao AgentState
```typescript
currentStep: number                        // índice atual no queryPlan
subResults: Record<string, unknown>[][]    // resultados acumulados por step
```

## Fora do escopo
- Otimização de queries (índices, EXPLAIN)
- Queries parametrizadas dinâmicas além dos parâmetros do driver
