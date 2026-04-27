import { z } from 'zod/v3'

export const QueryRequestSchema = z.object({
  question: z.string().min(1).max(500),
  conversationId: z.string().uuid().optional(),
})

export type QueryRequest = z.infer<typeof QueryRequestSchema>
