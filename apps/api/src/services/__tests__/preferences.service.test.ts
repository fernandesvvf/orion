import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { PrismaClient } from '@prisma/client'
import { PreferencesService } from '../preferences.service.js'

function createMockPrisma() {
  const upsert = vi.fn()
  const findMany = vi.fn()

  return {
    userMemory: {
      upsert,
      findMany,
    },
  } as unknown as PrismaClient
}

describe('PreferencesService (MEM-03)', () => {
  let mockPrisma: PrismaClient
  let service: PreferencesService

  beforeEach(() => {
    mockPrisma = createMockPrisma()
    service = new PreferencesService(mockPrisma)
  })

  describe('upsertMemory', () => {
    it('chama prisma.userMemory.upsert com os parâmetros corretos', async () => {
      const upsert = (mockPrisma as any).userMemory.upsert
      upsert.mockResolvedValue({})

      await service.upsertMemory('user-1', 'focus_region', 'Sul')

      expect(upsert).toHaveBeenCalledWith({
        where: { userId_topic: { userId: 'user-1', topic: 'focus_region' } },
        update: { value: 'Sul' },
        create: { userId: 'user-1', topic: 'focus_region', value: 'Sul' },
      })
    })

    it('atualiza valor existente no upsert', async () => {
      const upsert = (mockPrisma as any).userMemory.upsert
      upsert.mockResolvedValue({})

      await service.upsertMemory('user-1', 'focus_region', 'Nordeste')

      expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
        where: { userId_topic: { userId: 'user-1', topic: 'focus_region' } },
        update: { value: 'Nordeste' },
      }))
    })
  })

  describe('getMemories', () => {
    it('retorna array de memories ordenado por updatedAt desc', async () => {
      const findMany = (mockPrisma as any).userMemory.findMany
      findMany.mockResolvedValue([
        { topic: 'role', value: 'Gerente' },
        { topic: 'focus_region', value: 'Sul' },
      ])

      const result = await service.getMemories('user-1')

      expect(result).toEqual([
        { topic: 'role', value: 'Gerente' },
        { topic: 'focus_region', value: 'Sul' },
      ])
      expect(findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        select: { topic: true, value: true },
        orderBy: { updatedAt: 'desc' },
      })
    })

    it('retorna array vazio quando não há memories', async () => {
      const findMany = (mockPrisma as any).userMemory.findMany
      findMany.mockResolvedValue([])

      const result = await service.getMemories('user-1')

      expect(result).toEqual([])
    })
  })

  describe('getUserContext', () => {
    it('retorna string formatada quando há memories', async () => {
      const findMany = (mockPrisma as any).userMemory.findMany
      findMany.mockResolvedValue([
        { topic: 'focus_region', value: 'Sul' },
        { topic: 'role', value: 'Gerente Regional' },
      ])

      const result = await service.getUserContext('user-1')

      expect(result).toBe('focus_region: Sul\nrole: Gerente Regional')
    })

    it('retorna undefined quando não há memories', async () => {
      const findMany = (mockPrisma as any).userMemory.findMany
      findMany.mockResolvedValue([])

      const result = await service.getUserContext('user-1')

      expect(result).toBeUndefined()
    })
  })
})