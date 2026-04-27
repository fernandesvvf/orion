---
id: MEM-06
tipo: Agente
prioridade: Média
status: Pendente
depende_de: MEM-03, MEM-05
---

# MEM-06 — Nó `savePreferences`

## Contexto
Nó de I/O puro (sem LLM). Persiste `state.extractedPreferences` via `PreferencesService.upsertMemory`. Só roda quando `extractedPreferences` tem ao menos um item — a edge condition garante que é bypass quando está vazio.

## Critérios de aceite
- [ ] CA-01: Para cada item em `state.extractedPreferences`, chama `preferencesService.upsertMemory(userId, topic, value)`
- [ ] CA-02: Só roda quando `state.extractedPreferences.length > 0` (garantido pela edge condition)
- [ ] CA-03: `userId` lido de `state.userId` — se ausente, nó loga warning e faz bypass silencioso
- [ ] CA-04: Erros de persistência são logados mas não propagam exceção — não bloquear resposta ao usuário
- [ ] CA-05: Retorna `{ extractedPreferences: [] }` ao final — limpa o campo no estado
- [ ] CA-06: Arquivo: `apps/api/src/agent/nodes/save-preferences.node.ts`

## Contrato técnico

**Assinatura:**
```typescript
export function makeSavePreferencesNode(preferencesService: PreferencesService) {
  return async (state: AgentState): Promise<Partial<AgentState>>
}
```

**Edge condition:**
```typescript
// em edge-conditions.ts
function routeAfterExtract(state: AgentState): 'savePreferences' | 'summarize' | 'end' {
  if (state.extractedPreferences && state.extractedPreferences.length > 0) return 'savePreferences'
  if (state.needsSummarization) return 'summarize'
  return 'end'
}

function routeAfterSavePreferences(state: AgentState): 'summarize' | 'end' {
  return state.needsSummarization ? 'summarize' : 'end'
}
```

**Posição no grafo:**
```
extractMemoryNode → [routeAfterExtract]
  ├── has prefs      → savePreferencesNode → [routeAfterSavePreferences]
  │                                            ├── needsSummarization → summarizeNode
  │                                            └── otherwise          → END
  ├── needsSummarize → summarizeNode → END
  └── otherwise      → END
```

## Fora do escopo
- Rollback transacional se parte das upserts falhar
- Notificação ao usuário sobre preferences salvas
- Dry-run mode
