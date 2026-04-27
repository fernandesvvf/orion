import { PrismaClient } from '@prisma/client'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const prisma = new PrismaClient()

const TEST_EMAIL_SUFFIX = '@test-auth01.com'

describe('Prisma Schema — User + UserSession', () => {
  beforeAll(async () => {
    await prisma.$connect()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  beforeEach(async () => {
    await prisma.user.deleteMany({
      where: { email: { endsWith: TEST_EMAIL_SUFFIX } },
    })
  })

  it('creates User with unique email and role defaults to user', async () => {
    const user = await prisma.user.create({
      data: {
        email: `alice${TEST_EMAIL_SUFFIX}`,
        passwordHash: 'hashed_password_abc',
      },
    })

    expect(user.id).toBeDefined()
    expect(user.email).toBe(`alice${TEST_EMAIL_SUFFIX}`)
    expect(user.role).toBe('user')
    expect(user.createdAt).toBeInstanceOf(Date)
  })

  it('rejects duplicate email (unique constraint)', async () => {
    await prisma.user.create({
      data: {
        email: `bob${TEST_EMAIL_SUFFIX}`,
        passwordHash: 'hashed_password_abc',
      },
    })

    await expect(
      prisma.user.create({
        data: {
          email: `bob${TEST_EMAIL_SUFFIX}`,
          passwordHash: 'hashed_password_def',
        },
      })
    ).rejects.toThrow()
  })

  it('creates UserSession with unique tokenHash and FK to User', async () => {
    const user = await prisma.user.create({
      data: {
        email: `carol${TEST_EMAIL_SUFFIX}`,
        passwordHash: 'hashed_password_abc',
      },
    })

    const session = await prisma.userSession.create({
      data: {
        userId: user.id,
        tokenHash: 'tok_unique_hash_1',
        expiresAt: new Date(Date.now() + 86_400_000),
      },
    })

    expect(session.id).toBeDefined()
    expect(session.userId).toBe(user.id)
    expect(session.tokenHash).toBe('tok_unique_hash_1')
    expect(session.expiresAt).toBeInstanceOf(Date)
  })

  it('cascade deletes UserSessions when User is deleted', async () => {
    const user = await prisma.user.create({
      data: {
        email: `dave${TEST_EMAIL_SUFFIX}`,
        passwordHash: 'hashed_password_abc',
      },
    })

    await prisma.userSession.create({
      data: {
        userId: user.id,
        tokenHash: 'tok_cascade_test_hash',
        expiresAt: new Date(Date.now() + 86_400_000),
      },
    })

    await prisma.user.delete({ where: { id: user.id } })

    const remaining = await prisma.userSession.findMany({
      where: { userId: user.id },
    })
    expect(remaining).toHaveLength(0)
  })
})
