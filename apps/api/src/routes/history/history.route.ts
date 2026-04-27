import type { FastifyInstance } from 'fastify'
import { listConversations, getConversationMessages, deleteConversation } from './history.service.js'
import { authenticate } from '../../middleware/authenticate.js'
import { authorize } from '../../middleware/authorize.js'

export async function historyRoute(app: FastifyInstance) {
  const PROTECTED = { preHandler: [authenticate, authorize('user')] }

  app.get(
    '/history',
    {
      ...PROTECTED,
      schema: {
        tags: ['History'],
        summary: 'Listar todas as conversas',
        response: {
          200: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                firstQuestion: { type: 'string' },
                createdAt: { type: 'string' },
                _count: {
                  type: 'object',
                  properties: { messages: { type: 'number' } },
                },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const conversations = await listConversations(request.user.userId)
      return reply.status(200).send(conversations)
    },
  )

  app.get<{ Params: { id: string } }>(
    '/history/:id',
    {
      ...PROTECTED,
      schema: {
        tags: ['History'],
        summary: 'Mensagens de uma conversa',
        params: {
          type: 'object',
          properties: { id: { type: 'string' } },
          required: ['id'],
        },
        response: {
          200: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              firstQuestion: { type: 'string' },
              createdAt: { type: 'string' },
              messages: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    role: { type: 'string' },
                    content: { type: 'string' },
                    prose: { type: ['string', 'null'] },
                    chartPayload: {
                      type: ['object', 'null'],
                      properties: {
                        type: { type: 'string' },
                        title: { type: 'string' },
                        data: { type: 'array', items: { type: 'object', additionalProperties: true } },
                        xKey: { type: 'string' },
                        yKeys: { type: 'array', items: { type: 'string' } },
                      },
                      additionalProperties: true,
                    },
                    blocked: { type: ['boolean', 'null'] },
                    blockReason: { type: ['string', 'null'] },
                    createdAt: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const conversation = await getConversationMessages(request.params.id, request.user.userId)
      return reply.status(200).send(conversation)
    },
  )

  app.delete<{ Params: { id: string } }>(
    '/history/:id',
    {
      ...PROTECTED,
      schema: {
        tags: ['History'],
        summary: 'Deletar uma conversa',
        params: {
          type: 'object',
          properties: { id: { type: 'string' } },
          required: ['id'],
        },
        response: { 204: { type: 'null' } },
      },
    },
    async (request, reply) => {
      await deleteConversation(request.params.id, request.user.userId)
      return reply.status(204).send()
    },
  )
}
