import type { FastifyRequest, FastifyReply } from 'fastify'
import type { UserRole } from '@prisma/client'
import { AppError } from '../utils/errors.js'

const ROLE_HIERARCHY: Record<UserRole, number> = { user: 1, admin: 2 }

export function authorize(minRole: UserRole) {
  return async (request: FastifyRequest, _reply: FastifyReply): Promise<void> => {
    const userRole = request.user?.role

    if (!userRole) {
      throw new AppError('ACCESS_DENIED', 'Acesso negado', 403)
    }

    const userLevel = ROLE_HIERARCHY[userRole] ?? 0
    const requiredLevel = ROLE_HIERARCHY[minRole]

    if (userLevel < requiredLevel) {
      throw new AppError('ACCESS_DENIED', 'Acesso negado', 403)
    }
  }
}