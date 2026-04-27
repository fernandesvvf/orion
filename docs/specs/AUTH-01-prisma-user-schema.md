---
id: AUTH-01
tipo: Infra
prioridade: Alta
status: Pendente
depende_de: INF-04
---

# AUTH-01 — Prisma Schema: User + UserSession

## Contexto
Base de identidade do sistema. `User` armazena credenciais e papel. `UserSession` persiste refresh tokens hasheados para suportar logout e rotação de tokens sem manter estado em memória. Ambos vivem no mesmo banco PostgreSQL já configurado.

## Critérios de aceite
- [ ] CA-01: Tabela `User` criada com campos `id`, `email` (unique), `passwordHash`, `role`, `createdAt`
- [ ] CA-02: Tabela `UserSession` criada com `id`, `userId` (FK → User), `tokenHash`, `expiresAt`, `createdAt`
- [ ] CA-03: `role` é enum `UserRole` com valores `admin` e `user`
- [ ] CA-04: `UserSession.tokenHash` armazena hash SHA-256 do refresh token — nunca o token em plain text
- [ ] CA-05: `onDelete: Cascade` em `UserSession.userId` — sessões removidas ao deletar usuário
- [ ] CA-06: Migration roda limpa sem erros em `orion_dev`
- [ ] CA-07: Prisma Client regenerado após migration

## Contrato técnico

```prisma
enum UserRole {
  admin
  user
}

model User {
  id           String        @id @default(uuid())
  email        String        @unique
  passwordHash String
  role         UserRole      @default(user)
  createdAt    DateTime      @default(now())
  sessions     UserSession[]
  memories     UserMemory[]
}

model UserSession {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  tokenHash String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
}
```

## Fora do escopo
- Campos de perfil (nome, avatar) — adicionar quando necessário
- Tabela `UserMemory` — definida em MEM-02
- Verificação de email / OAuth
