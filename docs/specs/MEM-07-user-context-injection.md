---
id: MEM-07
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: MEM-03, MEM-04
---

# MEM-07 — Injeção de `userContext` nos Prompts

## Contexto
`userContext` é a string formatada das preferências do usuário (retornada por `PreferencesService.getUserContext`). Deve ser carregado no início de cada request e injetado nos prompts do planner e guardrails — personalizando follow-ups e adaptando o escopo ao perfil do usuário.

## Critérios de aceite
- [ ] CA-01: `query.service.ts` chama `preferencesService.getUserContext(userId)` antes de invocar o agente
- [ ] CA-02: `userContext` passado no estado inicial do `agent.invoke()`
- [ ] CA-03: Prompt do `plannerNode` inclui seção `userContext` no system prompt quando não undefined
- [ ] CA-04: Prompt do `guardrailsNode` inclui `userContext` para adaptar escopo permitido ao perfil
- [ ] CA-05: Quando `userContext` é undefined, prompts funcionam normalmente sem seção de contexto
- [ ] CA-06: Injeção condicional — sem string vazia ou "undefined" no prompt

## Contrato técnico

**query.service.ts — carregamento antecipado:**
```typescript
const userContext = await preferencesService.getUserContext(userId)

await agent.invoke(
  { question, userId, userContext },
  { configurable: { thread_id: activeConversationId } }
)
```

**Injeção no prompt (padrão para planner e guardrails):**
```typescript
const systemPrompt = [
  SYSTEM_BASE,
  userContext ? `\n## Contexto do usuário\n${userContext}` : '',
].join('')
```

**Exemplo de userContext formatado:**
```
focus_region: Sul
role: Gerente Regional
analysis_style: prefere comparações regionais
```

**Impacto esperado no comportamento:**
- Planner sugere queries focadas na região do usuário por padrão
- Guardrails relaxa/ajusta escopo com base no cargo detectado
- Synthesizer gera prosa mais relevante ao contexto do usuário

## Fora do escopo
- Cache de userContext por request (carrega uma vez, já é suficiente)
- UI para o usuário visualizar/editar suas preferences
- Versioning de prompts específico para usuários com contexto
