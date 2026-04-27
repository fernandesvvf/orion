import type { FastifyInstance, FastifyRequest } from 'fastify'
import '@fastify/cookie'
import { z } from 'zod/v3'
import {
  registerUser,
  loginUser,
  refreshTokens,
  logoutUser,
  RegInvalidCredentials,
  RegInvalidSession,
} from './auth.service.js'

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

const REFRESH_COOKIE = 'refresh_token'
const COOKIE_OPTIONS = {
  path: '/',
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  maxAge: 7 * 24 * 60 * 60, // 7 dias em segundos
}

function getRefreshToken(request: FastifyRequest): string {
  const token = request.cookies?.[REFRESH_COOKIE]
  if (!token) {
    throw new RegInvalidSession()
  }
  return token
}

export async function authRoute(app: FastifyInstance) {
  // POST /auth/register
  app.post('/auth/register', async (request, reply) => {
    const { email, password } = registerSchema.parse(request.body)

    const result = await registerUser(email, password)

    reply.setCookie(REFRESH_COOKIE, result.refreshToken, COOKIE_OPTIONS)
    return reply.status(200).send({
      accessToken: result.accessToken,
      user: result.user,
    })
  })

  // POST /auth/login
  app.post('/auth/login', async (request, reply) => {
    const { email, password } = loginSchema.parse(request.body)

    const result = await loginUser(email, password)

    reply.setCookie(REFRESH_COOKIE, result.refreshToken, COOKIE_OPTIONS)
    return reply.status(200).send({
      accessToken: result.accessToken,
      user: result.user,
    })
  })

  // POST /auth/refresh
  app.post('/auth/refresh', async (request, reply) => {
    const currentRefreshToken = getRefreshToken(request)

    const result = await refreshTokens(currentRefreshToken)

    reply.setCookie(REFRESH_COOKIE, result.refreshToken, COOKIE_OPTIONS)
    return reply.status(200).send({
      accessToken: result.accessToken,
    })
  })

  // POST /auth/logout
  app.post('/auth/logout', async (request, reply) => {
    const currentRefreshToken = getRefreshToken(request)

    await logoutUser(currentRefreshToken)

    reply.clearCookie(REFRESH_COOKIE, { path: '/' })
    return reply.status(204).send()
  })
}