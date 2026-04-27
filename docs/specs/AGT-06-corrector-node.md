---
id: AGT-06
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: AGT-05
---

# AGT-06 — Nó Corrector

## Contexto
Recebe a query com erro e a mensagem do Neo4j, e pede ao LLM para corrigir o Cypher. O resultado volta para o `cypherNode` que re-executa. Máximo de `config.agent.cypherMaxRetries` tentativas.

## Critérios de aceite
- [ ] CA-01: Recebe `state.cypherQuery` (query com erro) e `state.queryError` (mensagem do Neo4j)
- [ ] CA-02: Envia ambos ao LLM com prompt específico de correção
- [ ] CA-03: Incrementa `correctionAttempts`
- [ ] CA-04: Output validado com Zod: `{ query: z.string().min(1) }`
- [ ] CA-05: Cypher corrigido retornado é texto puro — sem markdown
- [ ] CA-06: Limpa `queryError` após correção (o executor vai re-popular se falhar novamente)

## Contrato técnico
- **Input:** `state.cypherQuery`, `state.queryError`, `state.correctionAttempts`
- **Output:** `{ cypherQuery: string, correctionAttempts: number, queryError: undefined }`
- **Modelo:** `config.models.cypher` (Sonnet)
- **Prompt:** `prompts/v1/corrector.prompt.ts`

## Fora do escopo
- Estratégias diferentes de correção por tipo de erro
- Fallback para query simplificada após esgotar tentativas
