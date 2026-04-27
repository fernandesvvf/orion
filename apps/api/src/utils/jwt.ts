import jwt from 'jsonwebtoken'
import { randomBytes, createHash } from 'node:crypto'
import { config } from '../config'
import { JwtError } from './errors'
import type { UserRole } from '@prisma/client'

export interface JwtPayload {
  userId: string
  email: string
  role: UserRole
}

export function generateAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.accessExpiresIn,
  })
}

export function generateRefreshToken(): string {
  return randomBytes(64).toString('hex')
}

export function verifyAccessToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload
    return decoded
  } catch {
    throw new JwtError()
  }
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}