import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres'
import { config } from '../config.js'

export type MemoryService = { checkpointer: PostgresSaver }

let instance: MemoryService | null = null

export async function createMemoryService(): Promise<MemoryService> {
  if (instance) return instance

  const checkpointer = PostgresSaver.fromConnString(config.db.url)
  await checkpointer.setup()

  instance = { checkpointer }
  return instance
}