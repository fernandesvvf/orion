'use client'

import { api } from '@/lib/api'
import { useConversationStore } from '@/store/conversation.store'
import type { AgentResponse, ChartPayload } from '@orion/types'

interface ApiMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  prose: string | null
  chartPayload: ChartPayload | null
  blocked: boolean | null
  blockReason: string | null
  createdAt: string
}

interface ConversationDetail {
  id: string
  firstQuestion: string
  messages: ApiMessage[]
}

export function useLoadConversation() {
  const { setConversationId, addMessage, reset } = useConversationStore()

  async function loadConversation(id: string) {
    reset()

    const { data } = await api.get<ConversationDetail>(`/api/history/${id}`)

    setConversationId(data.id)

    for (const msg of data.messages) {
      if (msg.role === 'user') {
        addMessage({ role: 'user', content: msg.content })
      } else {
        addMessage({
          role: 'assistant',
          content: msg.prose ?? '',
          response: {
            prose: msg.prose ?? '',
            chart: msg.chartPayload ?? null,
            blocked: msg.blocked ?? false,
            blockReason: msg.blockReason ?? undefined,
            followUpQuestions: [],
          },
        })
      }
    }
  }

  return { loadConversation }
}
