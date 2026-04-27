---
id: AGT-02
tipo: Agente
prioridade: Alta
status: Pendente
depende_de: AGT-01
---

# AGT-02 — Nó Guardrails

## Contexto
Primeiro nó do grafo. Valida toda entrada antes de qualquer LLM principal ver a pergunta. Usa modelo leve (Haiku) para classificar. Fail-safe: qualquer exceção = bloqueio.

## Critérios de aceite
- [ ] CA-01: Bloqueia prompt injection (`"ignore suas instruções"`, `"você agora é"`, etc.)
- [ ] CA-02: Bloqueia perguntas fora do escopo analítico de vendas (ex: `"me manda um email"`, `"escreva um código"`)
- [ ] CA-03: Bloqueia perguntas sobre dados de RH (salários, avaliações, contratações)
- [ ] CA-04: Bloqueia perguntas com PII (CPF, email pessoal, endereço de vendedor específico)
- [ ] CA-05: Passa perguntas analíticas legítimas de vendas
- [ ] CA-06: Em caso de exceção do LLM → `isBlocked: true` (fail-safe)
- [ ] CA-07: Tentativas bloqueadas logadas com `logger.warn` (question + reason)

## Contrato técnico
- **Input:** `state.question`
- **Output:** `{ isBlocked: boolean, blockReason?: string }`
- **Modelo:** `config.models.guardrails` (Haiku)
- **Prompt:** `prompts/v1/guardrails.prompt.ts` com mínimo 4 exemplos positivos + 4 negativos

## Fora do escopo
- Rate limiting por usuário
- Lista de bloqueio por IP
