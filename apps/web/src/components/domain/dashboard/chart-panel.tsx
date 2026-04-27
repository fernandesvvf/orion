'use client'

import { BarChart3 } from 'lucide-react'
import { useConversationStore } from '@/store/conversation.store'
import { DynamicChart } from './dynamic-chart'

export function ChartPanel() {
  const { selectedResponse: currentResponse, selectedIndex } = useConversationStore()

  return (
    <div className="flex w-[420px] flex-shrink-0 flex-col border-l border-border" style={{ background: 'hsl(var(--sidebar-bg))' }}>
      <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
        <span className="text-sm font-semibold text-foreground">Análise</span>
        {currentResponse?.chart && (
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium">
            {currentResponse.chart.type}
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {!currentResponse ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <BarChart3 className="mb-3 h-8 w-8 text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">
              O gráfico aparecerá aqui após a primeira pergunta.
            </p>
          </div>
        ) : currentResponse.blocked ? (
          <div className="p-5">
            <p className="text-sm text-muted-foreground">Pergunta bloqueada — sem dados para exibir.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 p-4">
            {currentResponse.chart && (
              <div className="rounded-2xl border border-border bg-card p-4">
                <DynamicChart chart={currentResponse.chart} />
              </div>
            )}
            {currentResponse.prose && (
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-sm leading-relaxed text-foreground">{currentResponse.prose}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
