---
id: INF-04
tipo: Infra
prioridade: Alta
status: Pendente
depende_de: INF-03
---

# INF-04 — Prisma Schema + Migration Inicial

## Contexto
O PostgreSQL armazena o histórico de conversas do chat. O `HistoryService` usa Prisma para persistir perguntas e respostas estruturadas. A sidebar exibe conversas usando o início da primeira pergunta como label (primeiros 100 chars).

## Critérios de aceite
- [ ] CA-01: `Conversation` criada automaticamente na primeira pergunta, com `firstQuestion` preenchido (primeiros 100 chars da pergunta)
- [ ] CA-02: `Message` armazena `role`, `content` (pergunta do usuário) e campos estruturados da resposta do agente (`prose`, `chartPayload`, `blocked`, `blockReason`)
- [ ] CA-03: `chartPayload` é `Json?` nullable — null quando o agente não retorna gráfico
- [ ] CA-04: Mensagens de usuário têm `prose`, `chartPayload`, `blocked`, `blockReason` como null
- [ ] CA-05: Migration roda limpa em `orion_dev` e `orion_test` sem erros
- [ ] CA-06: Prisma Client gerado e exportado via singleton em `utils/prisma.ts`

## Contrato técnico

```prisma
model Conversation {
  id            String    @id @default(uuid())
  firstQuestion String    @db.VarChar(100)
  createdAt     DateTime  @default(now())
  messages      Message[]
}

model Message {
  id             String       @id @default(uuid())
  conversationId String
  conversation   Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  role           String       // "user" | "assistant"
  content        String       // pergunta do usuário (vazio para assistant)
  prose          String?      // resposta analítica em texto
  chartPayload   Json?        // ChartPayload serializado
  blocked        Boolean?     // true se guardrails bloquearam
  blockReason    String?      // motivo do bloqueio (genérico ao usuário)
  createdAt      DateTime     @default(now())
}
```

- **Input:** `DATABASE_URL` configurada no `.env`
- **Output:** Prisma Client gerado, singleton exportado em `utils/prisma.ts`, migration aplicada

## Fora do escopo
- Paginação do histórico
- Soft delete de conversas
- Índices de performance (adicionar quando necessário)
