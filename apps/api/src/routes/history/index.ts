import type { FastifyInstance } from 'fastify'
import { historyRoute } from './history.route.js'

export async function historyRoutes(app: FastifyInstance) {
  await app.register(historyRoute)
}
