---
id: MEM-02
tipo: Infra
prioridade: Alta
status: Pendente
depende_de: AUTH-01
---

# MEM-02 — Prisma Schema: UserMemory (Long-term)

## Contexto
Preferências e contexto do usuário persistidos entre sessões. Diferente do template (que usa SQLite/Knex), Orion já tem PostgreSQL + Prisma — `UserMemory` segue o mesmo padrão. Uma row por (userId, topic) — topic é categoria de preferência (ex: `"focus_region"`, `"analysis_style"`). Formato flexível via campo `value: String` para não exigir migration a cada novo tipo de preferência.

## Critérios de aceite
- [ ] CA-01: Tabela `UserMemory` criada com `id`, `userId` (FK → User), `topic`, `value`, `updatedAt`
- [ ] CA-02: Constraint unique em `(userId, topic)` — upsert por (usuário + tópico)
- [ ] CA-03: `onDelete: Cascade` em `UserMemory.userId`
- [ ] CA-04: `updatedAt` atualizado automaticamente via `@updatedAt`
- [ ] CA-05: Migration roda limpa em `orion_dev`
- [ ] CA-06: `User` model em `schema.prisma` inclui relação `memories UserMemory[]`

## Contrato técnico

```prisma
model UserMemory {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  topic     String
  value     String
  updatedAt DateTime @updatedAt

  @@unique([userId, topic])
}
```

**Exemplos de topics para o domínio de vendas:**
```
focus_region      → "Sul"
analysis_style    → "prefere comparações regionais"
role              → "Gerente Regional"
preferred_period  → "últimos 3 meses"
```

## Fora do escopo
- Schema de `value` por topic (JSON tipado) — adicionar se necessário
- Paginação / listagem de memories no frontend
- TTL automático de memories antigas
