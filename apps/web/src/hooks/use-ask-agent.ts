'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useConversationStore } from '@/store/conversation.store'
import type { AgentResponse } from '@orion/types'
import type { AxiosError } from 'axios'

interface QueryResponse {
  conversationId: string
  response: AgentResponse
}

export function useAskAgent() {
  const queryClient = useQueryClient()
  const { conversationId, setConversationId, addMessage, replaceLastMessage } = useConversationStore()

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (question: string) =>
      api
        .post<QueryResponse>('/api/query', {
          question,
          ...(conversationId ? { conversationId } : {}),
        })
        .then((r) => r.data),
    onMutate: () => {
      // Adiciona placeholder do assistente para ser substituído no onSuccess/onError
      addMessage({ role: 'assistant', content: '' })
    },
    onSuccess: (data) => {
      setConversationId(data.conversationId)

      if (data.response.blocked) {
        replaceLastMessage({
          role: 'assistant',
          content: 'Sua pergunta não pôde ser processada porque está fora do escopo permitido.',
          response: data.response,
        })
      } else {
        replaceLastMessage({
          role: 'assistant',
          content: data.response.prose,
          response: data.response,
        })
      }

      queryClient.invalidateQueries({ queryKey: ['history'] })
    },
    onError: (error: AxiosError<{ error?: { code?: string; message?: string } }>) => {
      const status = error?.response?.status
      const apiCode = error?.response?.data?.error?.code
      const apiMessage = error?.response?.data?.error?.message

      // Guardrail bloqueado
      if (status === 403 || apiCode === 'GUARDRAIL_BLOCKED') {
        replaceLastMessage({
          role: 'assistant',
          content: 'Sua pergunta não pôde ser processada porque está fora do escopo permitido.',
          response: {
            prose: '',
            chart: null,
            blocked: true,
            blockReason: apiMessage ?? 'Fora do escopo',
            followUpQuestions: [],
          },
        })
        return
      }

      // Erro do agente (502)
      if (status === 502 || apiCode === 'AGENT_ERROR') {
        replaceLastMessage({
          role: 'assistant',
          content: apiMessage ?? 'O agente encontrou um erro ao processar sua pergunta.',
          error: {
            type: 'agent',
            message: apiMessage ?? 'Falha ao processar a pergunta',
          },
        })
        return
      }

      // Erro de rede / timeout / 500
      if (!status || status >= 500) {
        replaceLastMessage({
          role: 'assistant',
          content: 'Não foi possível conectar ao servidor. Verifique se a API está rodando.',
          error: {
            type: 'network',
            message: 'Falha de conexão com o servidor',
          },
        })
        return
      }

      // Outro erro
      replaceLastMessage({
        role: 'assistant',
        content: apiMessage ?? 'Ocorreu um erro inesperado.',
        error: {
          type: 'agent',
          message: apiMessage ?? 'Erro inesperado',
        },
      })
    },
  })

  return { ask: mutateAsync, isLoading: isPending }
}