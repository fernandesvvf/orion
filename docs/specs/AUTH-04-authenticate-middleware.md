---
id: AUTH-04
tipo: Backend
prioridade: Alta
status: Pendente
depende_de: AUTH-02
---

# AUTH-04 — Middleware `authenticate`

## Contexto
Plugin Fastify que valida o JWT do header `Authorization: Bearer <token>` e injeta o payload decodificado em `request.user`. Rotas protegidas decoram com `preHandler: [authenticate]`. Fail-fast: qualquer erro de validação retorna 401 sem revelar detalhes.

## Critérios de aceite
- [ ] CA-01: `authenticate` é um `preHandler` Fastify que lê `Authorization: Bearer <token>`
- [ ] CA-02: Token válido → `request.user` populado com `{ userId, email, role }`
- [ ] CA-03: Token ausente → 401 `{ error: 'Token ausente' }`
- [ ] CA-04: Token inválido ou expirado → 401 `{ error: 'Token inválido' }`
- [ ] CA-05: `request.user` tipado via declaração de módulo Fastify (`declare module 'fastify'`)
- [ ] CA-06: Middleware não acessa banco de dados — valida apenas assinatura JWT
- [ ] CA-07: Registrado como decorator Fastify para reutilização: `app.decorate('authenticate', ...)`

## Contrato técnico

```typescript
// apps/api/src/middleware/authenticate.ts

import type { FastifyRequest, FastifyReply } from 'fastify'
import { verifyAccessToken, type JwtPayload } from '../utils/jwt.js'

export async function authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>
```

**Declaração de tipo:**
```typescript
// apps/api/src/types/fastify.d.ts
declare module 'fastify' {
  interface FastifyRequest {
    user: JwtPayload
  }
}
```

**Uso em rota protegida:**
```typescript
app.post('/api/query', { preHandler: [app.authenticate] }, handler)
```

## Fora do escopo
- Refresh automático de token no middleware
- Autenticação por API key
- Whitelist de IPs
