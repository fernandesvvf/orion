import type { FastifyInstance } from 'fastify'
import { prisma } from '../../utils/prisma.js'
import { checkNeo4jHealth } from '../../services/neo4j.driver.js'

export async function healthRoute(app: FastifyInstance) {
  app.get(
    '/health',
    {
      schema: {
        tags: ['Health'],
        summary: 'Verificar saúde da API e bancos de dados',
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['ok', 'degraded'] },
              postgres: { type: 'boolean' },
              neo4j: { type: 'boolean' },
            },
          },
        },
      },
    },
    async (_request, reply) => {
      const [postgres, neo4j] = await Promise.all([
        prisma.$queryRaw`SELECT 1`.then(() => true).catch(() => false),
        checkNeo4jHealth(),
      ])

      const status = postgres && neo4j ? 'ok' : 'degraded'
      return reply.status(200).send({ status, postgres, neo4j })
    },
  )
}
