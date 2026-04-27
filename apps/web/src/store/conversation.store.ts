import { create } from 'zustand'
import type { AgentResponse } from '@orion/types'

export interface MessageError {
  type: 'network' | 'agent' | 'blocked'
  message: string
}

export interface Message {
  role: 'user' | 'assistant'
  content: string
  response?: AgentResponse
  error?: MessageError
}

interface ConversationStore {
  conversationId: string | null
  messages: Message[]
  selectedIndex: number | null
  selectedResponse: AgentResponse | null
  isLoading: boolean
  setConversationId: (id: string) => void
  addMessage: (msg: Message) => void
  replaceLastMessage: (msg: Message) => void
  selectMessage: (index: number) => void
  setLoading: (v: boolean) => void
  reset: () => void
}

export const useConversationStore = create<ConversationStore>()((set) => ({
  conversationId: null,
  messages: [],
  selectedIndex: null,
  selectedResponse: null,
  isLoading: false,
  setConversationId: (id) => set({ conversationId: id }),
  addMessage: (msg) => set((s) => {
    const messages = [...s.messages, msg]
    if (msg.role === 'assistant') {
      return {
        messages,
        selectedIndex: messages.length - 1,
        selectedResponse: msg.response ?? null,
      }
    }
    return { messages }
  }),
  replaceLastMessage: (msg) => set((s) => {
    const messages = s.messages.slice(0, -1)
    messages.push(msg)
    return {
      messages,
      selectedIndex: messages.length - 1,
      selectedResponse: msg.response ?? null,
    }
  }),
  selectMessage: (index) => set((s) => ({
    selectedIndex: index,
    selectedResponse: s.messages[index]?.response ?? null,
  })),
  setLoading: (v) => set({ isLoading: v }),
  reset: () => set({ conversationId: null, messages: [], selectedIndex: null, selectedResponse: null }),
}))
