import type { FastifyInstance } from 'fastify'
import { QueryRequestSchema } from './query.schema.js'
import { processQuery } from './query.service.js'
import { ValidationError } from '../../utils/errors.js'
import { authenticate } from '../../middleware/authenticate.js'
import { authorize } from '../../middleware/authorize.js'

export async function queryRoute(app: FastifyInstance) {
  app.post(
    '/query',
    {
      preHandler: [authenticate, authorize('user')],
      schema: {
        tags: ['Query'],
        summary: 'Fazer pergunta ao agente de vendas',
        body: {
          type: 'object',
          required: ['question'],
          properties: {
            question: { type: 'string', minLength: 1, maxLength: 500 },
            conversationId: { type: 'string', format: 'uuid' },
          },
        },
        response: {
          200: {
            type: 'object',
            properties: {
              conversationId: { type: 'string' },
              response: {
                type: 'object',
                properties: {
                  prose: { type: 'string' },
                  chart: {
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
                  blocked: { type: 'boolean' },
                  blockReason: { type: 'string' },
                  followUpQuestions: { type: 'array', items: { type: 'string' } },
                },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const parsed = QueryRequestSchema.safeParse(request.body)
      if (!parsed.success) {
        throw new ValidationError('Dados inválidos', parsed.error.flatten().fieldErrors as Record<string, string[]>)
      }

      const { question, conversationId } = parsed.data
      const result = await processQuery(question, request.user.userId, conversationId)

      return reply.status(200).send(result)
    },
  )
}
