# Skill: ui-component

> Use quando: criar componentes React do Orion — tanto UI genérica quanto de domínio (chat, dashboard, history).

---

## Hierarquia obrigatória — seguir antes de criar qualquer elemento

```
1. Consultar shadcn/ui → existe um componente?
   └── Sim → usar/instalar direto
   └── Não → dois shadcn combinados resolvem?
       └── Sim → compor sem criar nada novo
       └── Não → criar em components/ui/ seguindo padrão shadcn
```

---

## Dois tipos de componente

| Tipo | Pasta | Regra |
|---|---|---|
| UI Component | `components/ui/` | Sem contexto de negócio. Apenas props. Reutilizável em qualquer lugar. |
| Domain Component | `components/domain/` | Conhece AgentResponse, ChartPayload, Message. Usa hooks. Compõe UI components. |

---

## Componente central: DynamicChart

O componente mais crítico do Orion. Recebe `ChartPayload` e decide qual gráfico Recharts renderizar.

```tsx
// apps/web/src/components/ui/dynamic-chart.tsx
'use client'

import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, AreaChart, Area,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, Cell
} from 'recharts'
import type { ChartPayload } from '@orion/types'

const COLORS = ['#2563eb', '#16a34a', '#dc2626', '#d97706', '#7c3aed']

interface DynamicChartProps {
  payload: ChartPayload
  className?: string
}

export function DynamicChart({ payload, className }: DynamicChartProps) {
  const { type, data, xKey, yKeys, title } = payload

  const commonProps = {
    data,
    margin: { top: 8, right: 16, left: 0, bottom: 8 },
  }

  const renderChart = () => {
    switch (type) {
      case 'bar':
        return (
          <BarChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey={xKey} tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {yKeys.map((key, i) => (
              <Bar key={key} dataKey={key} fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} />
            ))}
          </BarChart>
        )

      case 'line':
        return (
          <LineChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey={xKey} tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {yKeys.map((key, i) => (
              <Line key={key} dataKey={key} stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
            ))}
          </LineChart>
        )

      case 'area':
        return (
          <AreaChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey={xKey} tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {yKeys.map((key, i) => (
              <Area key={key} dataKey={key} stroke={COLORS[i % COLORS.length]} fill={COLORS[i % COLORS.length]} fillOpacity={0.1} />
            ))}
          </AreaChart>
        )

      case 'pie':
        return (
          <PieChart>
            <Pie data={data} dataKey={yKeys[0]} nameKey={xKey} cx="50%" cy="50%" outerRadius={100} label>
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        )

      default:
        return null
    }
  }

  return (
    <div className={className}>
      <p className="mb-3 text-sm font-semibold text-gray-700">{title}</p>
      <ResponsiveContainer width="100%" height={280}>
        {renderChart() ?? <div />}
      </ResponsiveContainer>
    </div>
  )
}
```

---

## Template: Domain Component — ChatPanel

```tsx
// apps/web/src/components/domain/chat/chat-panel.tsx
'use client'

import { useState } from 'react'
import { useAskAgent } from '@/hooks/use-query'
import { useConversationStore } from '@/store/conversation.store'
import { MessageBubble } from './message-bubble'
import { QuestionInput } from './question-input'

export function ChatPanel() {
  const { messages } = useConversationStore()
  const { ask, isLoading } = useAskAgent()
  const [input, setInput] = useState('')

  async function handleSubmit() {
    if (!input.trim() || isLoading) return
    const question = input.trim()
    setInput('')
    await ask(question)
  }

  return (
    <div className="flex w-[480px] flex-col border-r border-gray-200 bg-white">
      <div className="border-b border-gray-200 px-6 py-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">Conversa</h2>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.map((msg, i) => (
          <MessageBubble key={i} role={msg.role} content={msg.content} />
        ))}
        {isLoading && <MessageBubble role="assistant" content="Analisando..." loading />}
      </div>
      <div className="border-t border-gray-200 p-4">
        <QuestionInput
          value={input}
          onChange={setInput}
          onSubmit={handleSubmit}
          disabled={isLoading}
        />
      </div>
    </div>
  )
}
```

---

## Template: Domain Component — ChartPanel

```tsx
// apps/web/src/components/domain/dashboard/chart-panel.tsx
'use client'

import { useConversationStore } from '@/store/conversation.store'
import { DynamicChart } from '@/components/ui/dynamic-chart'

export function ChartPanel() {
  const { currentResponse } = useConversationStore()

  if (!currentResponse) {
    return (
      <div className="flex flex-1 items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">Faça uma pergunta para ver a análise aqui</p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col bg-gray-50 p-6 gap-6">
      {currentResponse.chart && (
        <div className="rounded border border-gray-200 bg-white p-5">
          <DynamicChart payload={currentResponse.chart} />
        </div>
      )}
      <div className="rounded border border-gray-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">Análise</p>
        <p className="text-sm leading-relaxed text-gray-700">{currentResponse.prose}</p>
      </div>
    </div>
  )
}
```

---

## Estética Orion

- Fundo branco puro (`#FFFFFF`) para cards — sem gradientes
- `bg-gray-50` para áreas de background
- Border-radius: `rounded` (4px) para cards, inputs
- Bordas: `border border-gray-200`
- Labels de seção: `text-xs font-semibold uppercase tracking-wider text-gray-400`
- Números em destaque: `text-xl font-bold text-blue-600`
- Positivo: `text-green-600` | Negativo: `text-red-600`

---

## Segurança em componentes

```tsx
// ✅ SEGURO
<p>{response.prose}</p>

// ❌ PROIBIDO sem sanitização
<div dangerouslySetInnerHTML={{ __html: response.prose }} />
```

---

## Checklist antes de criar

- [ ] Consultou shadcn/ui (não reinventou o que já existe)
- [ ] Props tipadas com TypeScript (sem `any`)
- [ ] DynamicChart recebe `ChartPayload` completo (não props individuais)
- [ ] Sem `dangerouslySetInnerHTML` sem DOMPurify
- [ ] Sem `console.log` ou `debugger`
