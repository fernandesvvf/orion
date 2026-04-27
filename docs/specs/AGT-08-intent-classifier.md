---
id: AGT-08
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: AGT-03
---

# AGT-08 — Intent Classifier no Planner

## Contexto
Perguntas contextuais ("qual foi o melhor resultado que você mostrou?") e conceituais ("o que é churn?") não precisam de Cypher. O planner atual sempre roteia para o cypherNode. Este item adiciona `needsQuery: boolean` ao output do planner e uma edge condition que desvia direto para o synthesizer quando `needsQuery=false`, evitando erros de geração de Cypher e reduzindo latência.

## Critérios de aceite
- [ ] CA-01: `plannerNode` retorna `needsQuery: boolean` além dos campos existentes
- [ ] CA-02: Prompt do planner instrui o LLM a classificar: perguntas analíticas de dados → `true`, perguntas contextuais/conceituais → `false`
- [ ] CA-03: Edge condition `routeAfterPlanner` implementada como função pura em `edge-conditions.ts`
- [ ] CA-04: `routeAfterPlanner(state) === 'cypher'` quando `needsQuery=true`
- [ ] CA-05: `routeAfterPlanner(state) === 'synthesizer'` quando `needsQuery=false`
- [ ] CA-06: `AgentState` inclui campo `needsQuery: boolean`
- [ ] CA-07: Grafo atualizado — edge condicional após plannerNode substituindo edge direta para cypherNode
- [ ] CA-08: `turbo typecheck` sem erros após alterações

## Contrato técnico

**AgentState — campo novo:**
```typescript
needsQuery: boolean
```

**Edge condition nova:**
```typescript
routeAfterPlanner(state: AgentState): 'cypher' | 'synthesizer'
```

**Grafo atualizado:**
```
plannerNode → [routeAfterPlanner]
  ├── needsQuery=true  → cypherNode
  └── needsQuery=false → synthesizerNode
```

**Output do planner (schema Zod):**
```typescript
const PlannerOutputSchema = z.object({
  queryPlan: z.array(z.string()),
  needsQuery: z.boolean(),
})
```

**Exemplos de classificação para o prompt:**
- `"Qual região vendeu mais em Q1?"` → `needsQuery: true`
- `"O que você mostrou antes?"` → `needsQuery: false`
- `"Explique o conceito de ticket médio"` → `needsQuery: false`
- `"Quem são os top 5 vendedores por receita?"` → `needsQuery: true`

## Fora do escopo
- Reescrita completa do prompt do planner
- Classificação multi-intent (uma pergunta, múltiplos Cyphers)
- Cache de classificação
