---
id: FE-06
tipo: Frontend
prioridade: Média
status: Em progresso
depende_de: FE-02
---

# FE-06 — Estado de Erro e Guardrail Bloqueado

## Contexto

O chat-panel já renderiza mensagens bloqueadas com ShieldAlert, mas faltam estados visuais para:

- Mensagem bloqueada (guardrail) com prosa explicativa ao invés do texto original
- Erro de conexão (rede/tempo esgotado) — feedback na interface
- Erro do agente (falha interna) — feedback na interface
- Botão de retry para falhas

## Critérios de aceite

- [x] CA-01: Mensagem bloqueada por guardrail exibe aviso visual com ShieldAlert + prosa genérica
- [x] CA-02: Erro de rede/timeout exibe banner de erro no chat abaixo da mensagem do usuário
- [x] CA-03: Erro interno do agente exibe mensagem diferente de blocked
- [x] CA-04: Botão "Tentar novamente" ao lado de mensagens com erro
- [x] CA-05: Loading state já implementado (skeleton dots)
- [ ] CA-06: Mensagens com erro são identificáveis visualmente (borda/background distinto)
- [ ] CA-07: Tooltip explicativo no hover do ícone de erro

## Contrato técnico

```typescript
// Novo tipo na store
interface MessageError {
  type: "network" | "agent" | "blocked";
  message: string;
}

// Adicionar no Message da store
interface Message {
  // ... campos existentes
  error?: MessageError;
}
```

## Fora do escopo

- Toast notifications globais
- Error boundary do Next.js
- Logging de erros no frontend
