---
id: AUTH-05
tipo: Backend
prioridade: Média
status: Pendente
depende_de: AUTH-04
---

# AUTH-05 — Roles + Middleware `authorize`

## Contexto
Duas roles: `admin` (acesso total) e `user` (acesso às rotas de query e histórico). Middleware `authorize(role)` é factory que retorna um `preHandler` — sempre usado após `authenticate`. Rotas existentes `/api/query` e `/api/history` ficam protegidas, exigindo role `user` no mínimo.

## Critérios de aceite
- [ ] CA-01: `authorize(role)` retorna `preHandler` que verifica `request.user.role`
- [ ] CA-02: Role insuficiente → 403 `{ error: 'Acesso negado' }`
- [ ] CA-03: `admin` tem acesso a rotas de `user` (hierarquia: admin ≥ user)
- [ ] CA-04: `GET /api/history` protegido com `[authenticate, authorize('user')]`
- [ ] CA-05: `GET /api/history/:id` protegido com `[authenticate, authorize('user')]`
- [ ] CA-06: `POST /api/query` protegido com `[authenticate, authorize('user')]`
- [ ] CA-07: `GET /health` permanece público (sem middleware)
- [ ] CA-08: `turbo typecheck` sem erros após adicionar preHandlers

## Contrato técnico

```typescript
// apps/api/src/middleware/authorize.ts

import type { FastifyRequest, FastifyReply } from 'fastify'
import type { UserRole } from '@prisma/client'

const ROLE_HIERARCHY: Record<UserRole, number> = { user: 1, admin: 2 }

export function authorize(minRole: UserRole) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void>
}
```

**Encadeamento em rota:**
```typescript
app.post('/api/query', {
  preHandler: [app.authenticate, authorize('user')]
}, handler)
```

## Fora do escopo
- Permissões granulares por recurso (ABAC)
- Role `superadmin`
- Auditoria de acesso negado
