// langsmith SDK — precisa ser importado primeiro para auto-patching do tracing
import 'langsmith'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import cookie from '@fastify/cookie'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import { config } from './config.js'
import { logger } from './utils/logger.js'
import { registerErrorHandler } from './middleware/error-handler.js'
import { authenticate } from './middleware/authenticate.js'
import { queryRoutes } from './routes/query/index.js'
import { historyRoutes } from './routes/history/index.js'
import { healthRoute } from './routes/health/health.route.js'
import { authRoutes } from './routes/auth/index.js'
import { prisma } from './utils/prisma.js'
import { closeNeo4jDriver } from './services/neo4j.driver.js'

const app = Fastify({ loggerInstance: logger })

async function bootstrap() {
  await app.register(cors, {
    origin: config.env === 'production' ? false : true,
    credentials: true,
  })

  await app.register(cookie)

  await app.register(swagger, {
    openapi: {
      info: { title: 'Orion API', version: config.server.version },
      tags: [
        { name: 'Health', description: 'Status da API e bancos de dados' },
        { name: 'Query', description: 'Perguntas ao agente de vendas' },
        { name: 'History', description: 'Histórico de conversas' },
      ],
    },
  })

  await app.register(swaggerUi, { routePrefix: '/docs' })

  app.decorate('authenticate', authenticate)

  registerErrorHandler(app)

  await app.register(healthRoute)
  await app.register(queryRoutes, { prefix: '/api' })
  await app.register(authRoutes, { prefix: '/api' })
  await app.register(historyRoutes, { prefix: '/api' })

  app.addHook('onClose', async () => {
    await prisma.$disconnect()
    await closeNeo4jDriver()
  })

  await app.listen({ port: config.port, host: config.server.host })
  logger.info(`Orion API rodando na porta ${config.port}`)
  logger.info(`Swagger UI disponível em http://localhost:${config.port}/docs`)
}

bootstrap().catch((err) => {
  logger.error(err)
  process.exit(1)
})
