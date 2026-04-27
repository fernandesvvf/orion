import type { FastifyInstance } from 'fastify'
import { AppError } from '../utils/errors.js'
import { logger } from '../utils/logger.js'

export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      })
    }

    // Erro de validação do Fastify/Zod
    if (error.statusCode === 400 || error.validation) {
      return reply.status(422).send({
        error: { code: 'VALIDATION_ERROR', message: 'Dados inválidos' },
      })
    }

    logger.error({ err: error }, 'Erro não tratado')
    return reply.status(500).send({
      error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor' },
    })
  })
}
