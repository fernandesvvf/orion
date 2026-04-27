---
id: AGT-07
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: AGT-06
---

# AGT-07 — Nó Synthesizer

## Contexto
Último nó do grafo. Sintetiza todos os `queryResults` em prosa analítica, decide o tipo de gráfico que melhor representa os dados, e gera follow-up questions. Responde no idioma da pergunta original.

## Critérios de aceite
- [ ] CA-01: Gera `prose` — análise em linguagem natural dos resultados, no idioma da pergunta
- [ ] CA-02: Decide `chart.type` (`bar`, `line`, `pie`, `area`, `scatter`) com base nos dados
- [ ] CA-03: Monta `chart.data`, `chart.xKey`, `chart.yKeys` e `chart.title` a partir dos `queryResults`
- [ ] CA-04: Gera 3 `followUpQuestions` relevantes ao contexto
- [ ] CA-05: Se `queryResults` vazio → prosa explica que não há dados, `chart: null`
- [ ] CA-06: Se `state.queryError` persiste após retries → prosa explica falha técnica de forma genérica, `chart: null`
- [ ] CA-07: Output validado com Zod antes de montar `AgentResponse`

## Contrato técnico
- **Input:** `state.queryResults`, `state.question`, `state.queryError`
- **Output:** `{ response: AgentResponse }`
- **Modelo:** `config.models.synthesizer` (Sonnet)
- **Prompt:** `prompts/v1/synthesizer.prompt.ts`
- **Schema Zod:**
```typescript
{
  prose: z.string(),
  chartType: z.enum(['bar', 'line', 'pie', 'area', 'scatter', 'none']),
  chartTitle: z.string(),
  chartData: z.array(z.record(z.unknown())),
  xKey: z.string(),
  yKeys: z.array(z.string()),
  followUpQuestions: z.array(z.string()).length(3),
}
```

## AgentResponse atualizado
```typescript
interface AgentResponse {
  prose: string
  chart: ChartPayload | null
  blocked: boolean
  blockReason?: string
  followUpQuestions: string[]
}
```

## Fora do escopo
- Múltiplos gráficos por resposta
- Gráficos interativos (renderização é responsabilidade do frontend)
