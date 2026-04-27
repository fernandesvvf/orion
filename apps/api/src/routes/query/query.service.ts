import type { AgentResponse } from '@orion/types'
import { prisma } from '../../utils/prisma.js'
import { buildAgent } from '../../agent/factory.js'
import { PreferencesService } from '../../services/preferences.service.js'
import { AgentError } from '../../utils/errors.js'
import { logger } from '../../utils/logger.js'

// Singleton — o agente com checkpointer é construído uma vez no startup
let agentPromise: ReturnType<typeof buildAgent> | null = null
const preferencesService = new PreferencesService(prisma)

async function getAgent() {
  if (!agentPromise) {
    agentPromise = buildAgent()
  }
  return agentPromise
}

export interface QueryResult {
  conversationId: string
  response: AgentResponse
}

export async function processQuery(question: string, userId: string, conversationId?: string): Promise<QueryResult> {
  // Garante que a conversa existe no PostgreSQL
  const conversation = conversationId
    ? await prisma.conversation.findFirst({ where: { id: conversationId, userId }, select: { id: true } })
    : null

  const activeConversationId = conversation?.id ?? (
    await prisma.conversation.create({
      data: { firstQuestion: question.slice(0, 100), userId },
      select: { id: true },
    })
  ).id

  // Salva mensagem do usuário
  await prisma.message.create({
    data: {
      conversationId: activeConversationId,
      role: 'user',
      content: question,
    },
  })

  // MEM-07: Carrega userContext para o usuário antes de invocar o agente
  const userContext = await preferencesService.getUserContext(userId)

  // Conta mensagens existentes para detectar needsSummarization
  const messageCount = await prisma.message.count({
    where: { conversationId: activeConversationId },
  })

  // Executa o agente LangGraph com checkpointer (thread_id = conversationId)
  let finalState: Record<string, unknown>
  try {
    const { graph } = await getAgent()
    finalState = await graph.invoke(
      { question, userId, userContext, messageCount },
      { configurable: { thread_id: activeConversationId } },
    ) as Record<string, unknown>
  } catch (err) {
    logger.error({ err, question }, 'agent.invoke falhou')
    throw new AgentError()
  }

  const agentResponse = finalState['response'] as AgentResponse | null

  if (!agentResponse) {
    logger.error({ question, finalState }, 'agente não retornou response')
    throw new AgentError()
  }

  // Salva resposta do assistente
  await prisma.message.create({
    data: {
      conversationId: activeConversationId,
      role: 'assistant',
      content: '',
      prose: agentResponse.prose,
      chartPayload: agentResponse.chart ? JSON.parse(JSON.stringify(agentResponse.chart)) : undefined,
      blocked: agentResponse.blocked,
      blockReason: agentResponse.blockReason,
    },
  })

  return { conversationId: activeConversationId, response: agentResponse }
}
