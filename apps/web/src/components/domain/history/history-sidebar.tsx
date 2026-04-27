'use client'

import { useState } from 'react'
import { MessageSquare, SquarePen, Trash2 } from 'lucide-react'
import { useHistory } from '@/hooks/use-history'
import { useLoadConversation } from '@/hooks/use-load-conversation'
import { useDeleteConversation } from '@/hooks/use-delete-conversation'
import { useConversationStore } from '@/store/conversation.store'
import { cn } from '@/lib/utils'

export function HistorySidebar() {
  const { conversations, isLoading } = useHistory()
  const { conversationId, reset } = useConversationStore()
  const { loadConversation } = useLoadConversation()
  const { deleteConversation } = useDeleteConversation()
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  return (
    <aside className="flex w-64 flex-shrink-0 flex-col border-r border-border" style={{ background: 'hsl(var(--sidebar-bg))' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4">
        <span className="text-sm font-semibold text-foreground">Orion</span>
        <button
          onClick={reset}
          title="Nova conversa"
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/5 hover:text-foreground transition-colors"
        >
          <SquarePen className="h-4 w-4" />
        </button>
      </div>

      {/* Conversations */}
      <nav className="flex-1 overflow-y-auto px-2 pb-4 space-y-0.5">
        {isLoading && (
          <div className="space-y-1 px-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-8 animate-pulse rounded-lg bg-white/5" />
            ))}
          </div>
        )}

        {!isLoading && conversations.length === 0 && (
          <p className="px-3 py-4 text-xs text-muted-foreground">Nenhuma conversa ainda</p>
        )}

        {!isLoading && conversations.map((conv) => {
          const active = conv.id === conversationId
          const hovered = hoveredId === conv.id
          return (
            <div
              key={conv.id}
              className={cn(
                'group flex w-full items-center gap-2 rounded-lg px-3 py-2 transition-colors cursor-pointer',
                active ? 'bg-white/10' : hovered ? 'bg-white/5' : '',
              )}
              onMouseEnter={() => setHoveredId(conv.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => loadConversation(conv.id)}
            >
              <MessageSquare className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
              <span className={cn(
                'flex-1 truncate text-xs',
                active ? 'text-foreground font-medium' : 'text-muted-foreground group-hover:text-foreground',
              )}>
                {conv.firstQuestion}
              </span>
              {hovered && (
                <button
                  onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id) }}
                  className="flex-shrink-0 rounded p-0.5 text-muted-foreground hover:text-red-400 transition-colors"
                  title="Deletar conversa"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )
        })}
      </nav>
    </aside>
  )
}
