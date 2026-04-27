import type { PrismaClient } from '@prisma/client'

export class PreferencesService {
  constructor(private readonly db: PrismaClient) {}

  async upsertMemory(userId: string, topic: string, value: string): Promise<void> {
    await this.db.userMemory.upsert({
      where: { userId_topic: { userId, topic } },
      update: { value },
      create: { userId, topic, value },
    })
  }

  async getMemories(userId: string): Promise<Array<{ topic: string; value: string }>> {
    return await this.db.userMemory.findMany({
      where: { userId },
      select: { topic: true, value: true },
      orderBy: { updatedAt: 'desc' },
    })
  }

  async getUserContext(userId: string): Promise<string | undefined> {
    const memories = await this.getMemories(userId)
    if (memories.length === 0) return undefined
    return memories.map((m) => `${m.topic}: ${m.value}`).join('\n')
  }
}