import type { FastifyInstance } from 'fastify'
import { queryRoute } from './query.route.js'

export async function queryRoutes(app: FastifyInstance) {
  await app.register(queryRoute)
}
