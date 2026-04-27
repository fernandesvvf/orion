import { prisma } from '../../utils/prisma.js'
import { NotFoundError } from '../../utils/errors.js'

export async function listConversations(userId: string) {
  return prisma.conversation.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      firstQuestion: true,
      createdAt: true,
      _count: { select: { messages: true } },
    },
  })
}

export async function getConversationMessages(conversationId: string, userId: string) {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId },
    select: {
      id: true,
      firstQuestion: true,
      createdAt: true,
      messages: {
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          role: true,
          content: true,
          prose: true,
          chartPayload: true,
          blocked: true,
          blockReason: true,
          createdAt: true,
        },
      },
    },
  })

  if (!conversation) {
    throw new NotFoundError(`Conversa ${conversationId} não encontrada`)
  }

  return conversation
}

export async function deleteConversation(conversationId: string, userId: string) {
  const exists = await prisma.conversation.findFirst({
    where: { id: conversationId, userId },
    select: { id: true },
  })

  if (!exists) {
    throw new NotFoundError(`Conversa ${conversationId} não encontrada`)
  }

  await prisma.conversation.delete({ where: { id: conversationId } })
}
