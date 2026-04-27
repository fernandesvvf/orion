import type { AgentResponse } from './agent'

// POST /api/query
export interface AskRequest {
  question: string
  conversationId?: string
}

export interface AskResponse extends AgentResponse {
  conversationId: string
}

// GET /api/history
export interface ConversationSummary {
  id: string
  firstQuestion: string
  messageCount: number
  createdAt: string
}

export interface HistoryResponse {
  conversations: ConversationSummary[]
}

// Formato de erro padrão da API
export interface ApiError {
  error: {
    code: ErrorCode
    message: string
    details?: Record<string, string[]>
  }
}

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR'
  | 'AGENT_ERROR'
