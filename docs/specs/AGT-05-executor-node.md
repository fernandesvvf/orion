---
id: AGT-05
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: AGT-04
---

# AGT-05 — Nó Executor

## Contexto
Executa `state.cypherQuery` no Neo4j. Controla o loop multi-step: se há mais steps no `queryPlan`, acumula o resultado em `subResults` e volta ao `cypherNode` com `currentStep + 1`. Se todos os steps foram executados, sinaliza para o `synthesizerNode`.

## Critérios de aceite
- [ ] CA-01: Executa `state.cypherQuery` via `runQuery()` do neo4j.service
- [ ] CA-02: Sucesso + mais steps → acumula em `subResults`, incrementa `currentStep`, limpa `queryError`
- [ ] CA-03: Sucesso + último step → popula `queryResults` com todos os `subResults` acumulados
- [ ] CA-04: Erro de execução → popula `queryError` com a mensagem do erro Neo4j
- [ ] CA-05: Nunca lança exceção — captura tudo e popula `queryError`

## Contrato técnico
- **Input:** `state.cypherQuery`, `state.currentStep`, `state.queryPlan`, `state.subResults`
- **Output:** `{ queryResults?, subResults?, currentStep?, queryError? }`
- **Sem LLM** — apenas execução no Neo4j

## Edge condition atualizada
```typescript
routeAfterExecution(state):
  'corrector'   → queryError existe + correctionAttempts < max
  'cypher'      → sem queryError + ainda há steps no queryPlan
  'synthesizer' → sem queryError + último step concluído
```

## Fora do escopo
- Timeout de query configurável por request
- Paginação de resultados Neo4j
