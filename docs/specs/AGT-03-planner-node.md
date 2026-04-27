---
id: AGT-03
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: AGT-02
---

# AGT-03 — Nó Planner

## Contexto
Analisa a pergunta e decide se é simples (uma query) ou composta (múltiplas queries em sequência). Popula `queryPlan` com a lista de sub-perguntas que o `cypherNode` executará uma por vez, acumulando os resultados no `executorNode`.

## Critérios de aceite
- [ ] CA-01: Perguntas simples → `queryPlan` com 1 item (a própria pergunta)
- [ ] CA-02: Perguntas compostas → `queryPlan` com N sub-perguntas ordenadas logicamente
- [ ] CA-03: Cada sub-pergunta é autocontida — o `cypherNode` consegue gerar Cypher para ela sem contexto das outras
- [ ] CA-04: Máximo de 4 sub-perguntas por decomposição
- [ ] CA-05: Output validado com Zod antes de retornar ao estado

## Contrato técnico
- **Input:** `state.question`
- **Output:** `{ queryPlan: string[] }`
- **Modelo:** `config.models.planner` (Sonnet)
- **Prompt:** `prompts/v1/planner.prompt.ts` com exemplos de decomposição
- **Schema Zod:** `{ plan: z.array(z.string()).min(1).max(4) }`

## Fora do escopo
- Execução paralela das sub-queries (sempre sequencial no executor)
- Reordenação dinâmica do plano durante execução
