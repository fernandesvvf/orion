---
id: MEM-05
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: MEM-04, AGT-07
---

# MEM-05 — Nó `extractMemory`

## Contexto
Roda após o `synthesizerNode`. Analisa a pergunta do usuário e a resposta gerada e extrai fatos relevantes sobre o usuário (região de foco, cargo, padrões de análise, período preferido). Output é `extractedPreferences: Array<{ topic, value }>` no estado — persistido pelo nó seguinte (`savePreferences`).

## Critérios de aceite
- [ ] CA-01: Nó roda após `synthesizerNode` no grafo
- [ ] CA-02: LLM analisa `state.question` + `state.response.prose` e extrai preferências relevantes
- [ ] CA-03: Output validado pelo schema Zod antes de retornar ao estado
- [ ] CA-04: Se nenhuma preferência nova for detectada, retorna `extractedPreferences: []`
- [ ] CA-05: Prompt instrui o LLM a extrair apenas fatos explicitamente mencionados — não inferir
- [ ] CA-06: Nó não acessa banco de dados — apenas LLM + estado
- [ ] CA-07: Arquivo: `apps/api/src/agent/nodes/extract-memory.node.ts`

## Contrato técnico

**Schema de output (Zod):**
```typescript
const ExtractMemoryOutputSchema = z.object({
  extractedPreferences: z.array(z.object({
    topic: z.string(),
    value: z.string(),
  })),
})
```

**Topics esperados para o domínio de vendas:**
```
focus_region      → "Sul", "Nordeste", etc.
role              → "Gerente Regional", "VP Comercial"
analysis_style    → "prefere comparações", "foca em tendências"
preferred_period  → "últimos 3 meses", "Q1 2025"
```

**Assinatura do nó:**
```typescript
export function makeExtractMemoryNode(llm: OpenRouterService) {
  return async (state: AgentState): Promise<Partial<AgentState>>
}
```

**Posição no grafo:**
```
synthesizerNode → extractMemoryNode → [routeAfterExtract]
  ├── has preferences → savePreferencesNode
  └── no preferences  → [routeAfterExtract → summarize ou END]
```

## Fora do escopo
- Extração de fatos sobre terceiros (apenas sobre o usuário que perguntou)
- Validação semântica dos values (ex: verificar se região existe no grafo)
- Histórico de versões de preferências
