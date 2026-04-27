---
id: MEM-08
tipo: Agente
prioridade: Média
status: Pendente
depende_de: MEM-03, MEM-04
---

# MEM-08 — Nó `summarize`

## Contexto
Quando o histórico de uma sessão cresce além de `MAX_MESSAGES_TO_SUMMARIZE` mensagens, o LangGraph leva tokens crescentes por request. O nó `summarize` comprime o histórico em um resumo conciso e persiste como `UserMemory` com topic `conversation_summary` — garantindo que a próxima sessão comece com contexto condensado, não o histórico bruto.

`needsSummarization` é definido como `true` pelo `synthesizerNode` quando `messages.length >= MAX_MESSAGES_TO_SUMMARIZE`.

## Critérios de aceite
- [ ] CA-01: Nó roda apenas quando `state.needsSummarization === true`
- [ ] CA-02: LLM gera resumo da conversa com base no histórico atual (`state.messages` ou par question/response)
- [ ] CA-03: Resumo salvo via `preferencesService.upsertMemory(userId, 'conversation_summary', summary)`
- [ ] CA-04: `needsSummarization` retorna `false` no estado ao final
- [ ] CA-05: `MAX_MESSAGES_TO_SUMMARIZE` lido de `config.ts` (default: 6)
- [ ] CA-06: `synthesizerNode` detecta e seta `needsSummarization: true` quando limiar atingido
- [ ] CA-07: Erro no LLM de sumarização loga warning mas não bloqueia — estado retorna `needsSummarization: false`
- [ ] CA-08: Arquivo: `apps/api/src/agent/nodes/summarization.node.ts`

## Contrato técnico

**Assinatura:**
```typescript
export function makeSummarizationNode(
  llm: OpenRouterService,
  preferencesService: PreferencesService
) {
  return async (state: AgentState): Promise<Partial<AgentState>>
}
```

**Schema do output LLM (Zod):**
```typescript
const SummarizationOutputSchema = z.object({
  summary: z.string(),  // resumo conciso da sessão
})
```

**Config:**
```typescript
// config.ts
agent: {
  maxMessagesToSummarize: Number(process.env.MAX_MESSAGES_TO_SUMMARIZE ?? 6)
}
```

**Detecção no synthesizerNode:**
```typescript
const needsSummarization = (state.messages?.length ?? 0) >= config.agent.maxMessagesToSummarize

return { response: agentResponse, needsSummarization }
```

**Posição no grafo:**
```
savePreferencesNode → [routeAfterSavePreferences]
  └── needsSummarization → summarizeNode → END

extractMemoryNode → [routeAfterExtract]
  └── needsSummarization (sem prefs) → summarizeNode → END
```

## Fora do escopo
- Truncamento do histórico no checkpointer após sumarização
- Múltiplos níveis de resumo (resumo de resumos)
- Exportação do resumo para o usuário
