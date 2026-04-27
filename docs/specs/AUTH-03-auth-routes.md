---
id: AUTH-03
tipo: Backend
prioridade: Alta
status: Pendente
depende_de: AUTH-02
---

# AUTH-03 — Rotas de Autenticação

## Contexto
CRUD de identidade: registro, login, renovação de token e logout. Todas as rotas validam input via Zod antes de qualquer lógica. Refresh token trafega em cookie HttpOnly para não ficar exposto ao JS do frontend.

## Critérios de aceite
- [ ] CA-01: `POST /auth/register` cria usuário, retorna access token e seta cookie HttpOnly com refresh token
- [ ] CA-02: `POST /auth/login` valida credenciais com bcrypt, retorna access token e seta cookie HttpOnly
- [ ] CA-03: `POST /auth/refresh` lê cookie, valida hash contra `UserSession`, retorna novo access token e rotaciona refresh token
- [ ] CA-04: `POST /auth/logout` invalida `UserSession` do refresh token atual, limpa cookie
- [ ] CA-05: Senha hasheada com `bcrypt` (rounds: 12) — nunca armazenada plain
- [ ] CA-06: Email duplicado no register retorna 409 com mensagem genérica
- [ ] CA-07: Credenciais inválidas no login retornam 401 com mensagem genérica (sem diferenciar email/senha)
- [ ] CA-08: Refresh token expirado ou inexistente retorna 401
- [ ] CA-09: Input de todas as rotas validado com Zod antes de processar
- [ ] CA-10: Cookie configurado: `httpOnly: true`, `secure: true` em produção, `sameSite: 'strict'`, `maxAge: 7d`

## Contrato técnico

**POST /auth/register**
```typescript
Body:    { email: string; password: string }  // min 8 chars
200:     { accessToken: string; user: { id, email, role } }
Cookie:  refresh_token (HttpOnly)
409:     { error: 'Email já cadastrado' }
```

**POST /auth/login**
```typescript
Body:    { email: string; password: string }
200:     { accessToken: string; user: { id, email, role } }
Cookie:  refresh_token (HttpOnly)
401:     { error: 'Credenciais inválidas' }
```

**POST /auth/refresh**
```typescript
Cookie:  refresh_token
200:     { accessToken: string }
Cookie:  refresh_token (novo, rotacionado)
401:     { error: 'Sessão inválida' }
```

**POST /auth/logout**
```typescript
Cookie:  refresh_token
204:     (sem body)
Cookie:  refresh_token removido
```

**Estrutura de arquivos:**
```
apps/api/src/routes/auth/
├── index.ts          # registro das rotas no Fastify
├── auth.route.ts     # handlers + schemas Zod
└── auth.service.ts   # lógica: hash, DB, token gen
```

**Dependência:** `bcryptjs` + `@types/bcryptjs`, `@fastify/cookie`

## Fora do escopo
- Rate limiting por IP (adicionar em QA)
- Verificação de email
- Fluxo de reset de senha
