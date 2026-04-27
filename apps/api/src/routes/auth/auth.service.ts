import bcrypt from 'bcryptjs'
import { prisma } from '../../utils/prisma.js'
import { generateAccessToken, generateRefreshToken, hashToken } from '../../utils/jwt.js'
import { AppError } from '../../utils/errors.js'
import type { JwtPayload } from '../../utils/jwt.js'

const BCRYPT_ROUNDS = 12

export interface AuthResult {
  accessToken: string
  user: { id: string; email: string; role: string }
}

export interface AuthResultWithRefresh extends AuthResult {
  refreshToken: string
}

export async function registerUser(email: string, password: string): Promise<AuthResultWithRefresh> {
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    throw new RegEmailConflict()
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  const user = await prisma.user.create({
    data: { email, passwordHash },
    select: { id: true, email: true, role: true },
  })

  const payload: JwtPayload = { userId: user.id, email: user.email, role: user.role }
  const accessToken = generateAccessToken(payload)
  const refreshToken = generateRefreshToken()

  await prisma.userSession.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  })

  return { accessToken, user, refreshToken }
}

export async function loginUser(email: string, password: string): Promise<AuthResultWithRefresh> {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, role: true, passwordHash: true } })
  if (!user) {
    throw new RegInvalidCredentials()
  }

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) {
    throw new RegInvalidCredentials()
  }

  const payload: JwtPayload = { userId: user.id, email: user.email, role: user.role }
  const accessToken = generateAccessToken(payload)
  const refreshToken = generateRefreshToken()

  await prisma.userSession.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  })

  return {
    accessToken,
    user: { id: user.id, email: user.email, role: user.role },
    refreshToken,
  }
}

export async function refreshTokens(currentRefreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
  const tokenHash = hashToken(currentRefreshToken)
  const session = await prisma.userSession.findUnique({
    where: { tokenHash },
    include: { user: { select: { id: true, email: true, role: true } } },
  })

  if (!session || session.expiresAt < new Date()) {
    throw new RegInvalidSession()
  }

  // Rotaciona: remove sessão antiga, cria nova
  await prisma.userSession.delete({ where: { id: session.id } })

  const payload: JwtPayload = { userId: session.user.id, email: session.user.email, role: session.user.role }
  const accessToken = generateAccessToken(payload)
  const refreshToken = generateRefreshToken()

  await prisma.userSession.create({
    data: {
      userId: session.user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  })

  return { accessToken, refreshToken }
}

export async function logoutUser(currentRefreshToken: string): Promise<void> {
  const tokenHash = hashToken(currentRefreshToken)
  await prisma.userSession.deleteMany({ where: { tokenHash } })
}

// Error classes específicos do auth
export class RegEmailConflict extends AppError {
  constructor() { super('EMAIL_CONFLICT', 'Email já cadastrado', 409) }
}

export class RegInvalidCredentials extends AppError {
  constructor() { super('INVALID_CREDENTIALS', 'Credenciais inválidas', 401) }
}

export class RegInvalidSession extends AppError {
  constructor() { super('INVALID_SESSION', 'Sessão inválida', 401) }
}
