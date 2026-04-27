import type { FastifyRequest, FastifyReply } from 'fastify'
import { verifyAccessToken } from '../utils/jwt.js'
import { JwtError } from '../utils/errors.js'

export async function authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const header = request.headers.authorization

  if (!header || !header.startsWith('Bearer ')) {
    throw new JwtError('Token ausente')
  }

  const token = header.slice(7)
  const payload = verifyAccessToken(token)
  request.user = payload
}