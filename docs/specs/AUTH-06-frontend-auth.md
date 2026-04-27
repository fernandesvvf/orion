---
id: AUTH-06
tipo: Frontend
prioridade: Alta
status: Pendente
depende_de: AUTH-03, INF-07
---

# AUTH-06 — Frontend: Login, Cadastro e Interceptor Axios

## Contexto
Fluxo de autenticação no Next.js: páginas de login/cadastro, armazenamento do access token em memória (não localStorage), e interceptor axios que injeta o token em toda request e faz refresh automático quando recebe 401. O refresh token fica no cookie HttpOnly (gerenciado pelo browser).

## Critérios de aceite
- [ ] CA-01: Página `/login` com form (email + senha), validação client-side com react-hook-form + Zod
- [ ] CA-02: Página `/register` com form (email + senha + confirmação), validação client-side
- [ ] CA-03: Access token armazenado em memória (Zustand store) — nunca em localStorage
- [ ] CA-04: Interceptor axios injeta `Authorization: Bearer <token>` em toda request autenticada
- [ ] CA-05: Interceptor detecta resposta 401, chama `POST /auth/refresh`, obtém novo token e retenta request original
- [ ] CA-06: Falha no refresh (cookie expirado/inválido) → redireciona para `/login`
- [ ] CA-07: Rota `/` redireciona para `/login` se não autenticado (middleware Next.js ou `useAuth` hook)
- [ ] CA-08: Botão de logout chama `POST /auth/logout` e limpa store
- [ ] CA-09: Estado de loading nos forms durante chamadas de API

## Contrato técnico

**Zustand store:**
```typescript
interface AuthStore {
  accessToken: string | null
  user: { id: string; email: string; role: UserRole } | null
  setAuth: (token: string, user: AuthStore['user']) => void
  clearAuth: () => void
}
```

**Axios interceptor (request):**
```typescript
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
```

**Axios interceptor (response — refresh):**
```typescript
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401 && !error.config._retry) {
      // chama /auth/refresh, atualiza store, retenta
    }
    return Promise.reject(error)
  }
)
```

**Estrutura de arquivos:**
```
apps/web/src/
├── app/(auth)/login/page.tsx
├── app/(auth)/register/page.tsx
├── lib/api.ts            # instância axios + interceptors
├── stores/auth.store.ts  # Zustand
└── hooks/useAuth.ts      # helper para verificar autenticação
```

## Fora do escopo
- "Lembrar de mim" (refresh token de maior duração)
- SSO / OAuth
- 2FA
