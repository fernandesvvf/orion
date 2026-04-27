'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useConversationStore } from '@/store/conversation.store'

export function useDeleteConversation() {
  const queryClient = useQueryClient()
  const { conversationId, reset } = useConversationStore()

  const { mutate: deleteConversation, isPending } = useMutation({
    mutationFn: (id: string) => api.delete(`/api/history/${id}`),
    onSuccess: (_, id) => {
      if (id === conversationId) reset()
      queryClient.invalidateQueries({ queryKey: ['history'] })
    },
  })

  return { deleteConversation, isPending }
}
