import type { FastifyInstance } from 'fastify'
import { authRoute } from './auth.route.js'

export async function authRoutes(app: FastifyInstance) {
  await app.register(authRoute)
}
