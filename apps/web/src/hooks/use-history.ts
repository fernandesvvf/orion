'use client'

import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { ConversationSummary } from '@orion/types'

export function useHistory() {
  const { data, isLoading } = useQuery<ConversationSummary[]>({
    queryKey: ['history'],
    queryFn: () => api.get<ConversationSummary[]>('/api/history').then((r) => r.data),
    staleTime: 60_000,
  })

  return { conversations: data ?? [], isLoading }
}
