# Skill: ui-page

> Use quando: criar ou editar páginas Next.js (App Router), layouts, hooks de dados (TanStack Query, Zustand) do Orion.

---

## Arquitetura frontend

```
Page (orquestra)  →  Hook (dados)  →  Component (UI)
```

- **Page:** Server Component por padrão. Sem lógica inline. Orquestra hooks e componentes.
- **Hook:** busca e muta dados. Sem JSX. Um arquivo por domínio.
- **Component:** renderiza. Sem fetch inline. Ver `ui-component.md`.

---

## Layout principal — chat + dashboard lado a lado

```
┌─────────────────────────────────────────────────────────┐
│  [HistorySidebar]  │     [ChatPanel]    │  [ChartPanel] │
│  histórico de      │  input + mensagens │  gráfico      │
│  conversas         │                   │  dinâmico +   │
│                    │                   │  prosa        │
└─────────────────────────────────────────────────────────┘
```

---

## Server vs Client Component

| Server Component | Client Component (`'use client'`) |
|---|---|
| Layout estático | Usa `useState` ou `useEffect` |
| Sem interatividade | Usa hooks TanStack Query |
| Metadata/SEO | Tem eventos de usuário (submit, click) |

---

## Template: página principal

```tsx
// apps/web/src/app/page.tsx
import type { Metadata } from 'next'
import { ChatPanel } from '@/components/domain/chat/chat-panel'
import { ChartPanel } from '@/components/domain/dashboard/chart-panel'
import { HistorySidebar } from '@/components/domain/history/history-sidebar'

export const metadata: Metadata = {
  title: 'Orion — Sales Intelligence',
  description: 'Converse com seus dados de vendas em linguagem natural.',
}

export default function HomePage() {
  return (
    <div className="flex h-screen bg-gray-50">
      <HistorySidebar />
      <main className="flex flex-1 gap-0">
        <ChatPanel />
        <ChartPanel />
      </main>
    </div>
  )
}
```

---

## Template: hook de mutation (pergunta ao agente)

```typescript
// apps/web/src/hooks/use-query.ts
import { useMutation } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { AskRequest, AgentResponse } from '@orion/types'
import { useConversationStore } from '@/store/conversation.store'

export function useAskAgent() {
  const { setResponse, addMessage, conversationId, setConversationId } = useConversationStore()

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (question: string) =>
      api.post<AgentResponse & { conversationId: string }>('/api/query', {
        question,
        conversationId,
      } satisfies AskRequest).then(r => r.data),
    onSuccess: (data) => {
      setConversationId(data.conversationId)
      addMessage({ role: 'user', content: data.prose }) // simplificado
      setResponse(data)
    },
  })

  return { ask: mutateAsync, isLoading: isPending }
}
```

---

## Template: hook de query (histórico)

```typescript
// apps/web/src/hooks/use-history.ts
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { ConversationSummary } from '@orion/types'

export const historyKeys = {
  all: ['history'] as const,
}

export function useHistory() {
  const { data, isLoading } = useQuery<ConversationSummary[]>({
    queryKey: historyKeys.all,
    queryFn: () => api.get<ConversationSummary[]>('/api/history').then(r => r.data),
    staleTime: 60_000,
  })
  return { conversations: data ?? [], isLoading }
}
```

---

## Zustand — estado de conversa ativa

```typescript
// apps/web/src/store/conversation.store.ts
import { create } from 'zustand'
import type { AgentResponse } from '@orion/types'

interface Message { role: 'user' | 'assistant'; content: string }

interface ConversationStore {
  conversationId: string | null
  messages: Message[]
  currentResponse: (AgentResponse & { conversationId: string }) | null
  setConversationId: (id: string) => void
  addMessage: (msg: Message) => void
  setResponse: (r: AgentResponse & { conversationId: string }) => void
  reset: () => void
}

export const useConversationStore = create<ConversationStore>()((set) => ({
  conversationId: null,
  messages: [],
  currentResponse: null,
  setConversationId: (id) => set({ conversationId: id }),
  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  setResponse: (r) => set({ currentResponse: r }),
  reset: () => set({ conversationId: null, messages: [], currentResponse: null }),
}))
```

---

## Requisições à API — usar instância configurada

```typescript
// ✅ CORRETO
import { api } from '@/lib/api'
const res = await api.post('/api/query', body)

// ❌ ERRADO — perde baseURL e headers
const res = await fetch('http://localhost:3001/api/query', ...)
```

---

## Regra: `useSearchParams` exige `Suspense`

```tsx
// ✅ CORRETO
import { Suspense } from 'react'
function Content() {
  const searchParams = useSearchParams()
  // ...
}
export default function Page() {
  return <Suspense><Content /></Suspense>
}
```

---

## Checklist de conclusão

- [ ] Server Component por padrão (`'use client'` apenas quando necessário)
- [ ] `metadata` exportado na página principal
- [ ] Skeleton screen para estados de loading
- [ ] Estado de erro tratado no hook (não deixar falha silenciosa)
- [ ] `turbo typecheck && turbo lint` passando
