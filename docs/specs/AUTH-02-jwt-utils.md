---
id: AUTH-02
tipo: Backend
prioridade: Alta
status: Pendente
depende_de: AUTH-01
---

# AUTH-02 — Utilitário JWT

## Contexto
Funções puras de geração e verificação de tokens. Separadas do middleware para facilitar teste unitário. Access token tem vida curta (15 min) para minimizar janela de comprometimento. Refresh token tem vida longa (7 dias) e é persistido hasheado no banco via `UserSession`.

## Critérios de aceite
- [ ] CA-01: `generateAccessToken(payload)` retorna JWT assinado com `JWT_SECRET`, expiração 15 min
- [ ] CA-02: `generateRefreshToken()` retorna string aleatória de 64 bytes em hex (não JWT)
- [ ] CA-03: `verifyAccessToken(token)` retorna payload tipado ou lança `JwtError` se inválido/expirado
- [ ] CA-04: `hashToken(token)` retorna SHA-256 hex — usado para armazenar/comparar refresh tokens
- [ ] CA-05: `JWT_SECRET` lida de `config.ts` — nunca hardcoded
- [ ] CA-06: Tipos do payload exportados: `JwtPayload { userId: string; email: string; role: UserRole }`
- [ ] CA-07: `JwtError` é subclasse de `AppError` com status 401

## Contrato técnico

```typescript
// apps/api/src/utils/jwt.ts

export interface JwtPayload {
  userId: string
  email: string
  role: UserRole
}

export function generateAccessToken(payload: JwtPayload): string
export function generateRefreshToken(): string         // crypto.randomBytes(64).toString('hex')
export function verifyAccessToken(token: string): JwtPayload  // lança JwtError se inválido
export function hashToken(token: string): string       // SHA-256 hex
```

**Dependência:** `jsonwebtoken` + `@types/jsonwebtoken`

**Variáveis de ambiente:**
```
JWT_SECRET=<string longa gerada via crypto>
```

## Fora do escopo
- Rotação automática de `JWT_SECRET`
- Tokens de curta duração para operações sensíveis
- Blacklist de access tokens (tratado via expiração curta)
