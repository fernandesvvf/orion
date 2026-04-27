import { ChatOpenAI } from '@langchain/openai'
import { SystemMessage, HumanMessage } from '@langchain/core/messages'
import type { z } from 'zod/v3'
import { config } from '../config.js'
import { logger } from '../utils/logger.js'

function makeClient(modelName: string): ChatOpenAI {
  return new ChatOpenAI({
    apiKey: config.openrouter.apiKey,
    modelName,
    temperature: config.openrouter.temperature,
    maxRetries: config.openrouter.maxRetries,
    configuration: {
      baseURL: config.openrouter.baseUrl,
      defaultHeaders: {
        'HTTP-Referer': config.openrouter.httpReferer,
        'X-Title': config.openrouter.xTitle,
      },
    },
  })
}

const RATE_LIMIT_RETRY_DELAYS_MS = [2000, 5000, 10000] // backoff: 2s → 5s → 10s

function isRateLimitError(message: string): boolean {
  return message.includes('429') || message.toLowerCase().includes('rate limit')
}

export class OpenRouterService {
  private readonly primaryClient: ChatOpenAI
  private readonly fallbackClient: ChatOpenAI
  readonly modelName: string

  constructor(modelName: string) {
    this.modelName = modelName
    this.primaryClient = makeClient(modelName)
    this.fallbackClient = modelName === config.openrouter.fallbackModel
      ? this.primaryClient
      : makeClient(config.openrouter.fallbackModel)
  }

  private async invokeWithBackoff(
    client: ChatOpenAI,
    messages: (SystemMessage | HumanMessage)[],
    name: string,
  ): Promise<string> {
    for (let attempt = 0; attempt <= RATE_LIMIT_RETRY_DELAYS_MS.length; attempt++) {
      try {
        const response = await client.invoke(messages)
        return typeof response.content === 'string'
          ? response.content.trim()
          : JSON.stringify(response.content)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        const delayMs = RATE_LIMIT_RETRY_DELAYS_MS[attempt]

        if (isRateLimitError(message) && delayMs !== undefined) {
          logger.warn({ modelName: name, attempt: attempt + 1, delayMs }, 'OpenRouter: rate limit — backoff antes de retry')
          await new Promise((resolve) => setTimeout(resolve, delayMs))
          continue
        }

        throw error
      }
    }

    throw new Error('Rate limit persistiu após todos os retries')
  }

  async generateStructured<T>(
    systemPrompt: string,
    userPrompt: string,
    schema: z.ZodSchema<T>,
  ): Promise<{ success: true; data: T } | { success: false; error: string }> {
    const messages = [
      new SystemMessage(systemPrompt),
      new HumanMessage(userPrompt),
    ]

    const clients = this.primaryClient === this.fallbackClient
      ? [{ client: this.primaryClient, name: this.modelName }]
      : [
          { client: this.primaryClient, name: this.modelName },
          { client: this.fallbackClient, name: config.openrouter.fallbackModel },
        ]

    for (const { client, name } of clients) {
      try {
        const raw = await this.invokeWithBackoff(client, messages, name)

        const cleaned = raw
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim()

        let parsed: unknown
        try {
          parsed = JSON.parse(cleaned)
        } catch {
          logger.warn({ raw: cleaned, modelName: name }, 'OpenRouter: resposta não é JSON válido')
          return { success: false, error: `Resposta não é JSON válido: ${cleaned.slice(0, config.openrouter.logSnippetLength)}` }
        }

        const validated = schema.safeParse(parsed)
        if (!validated.success) {
          logger.warn({ parsed, errors: validated.error.flatten(), modelName: name }, 'OpenRouter: JSON não passou no schema Zod')
          return { success: false, error: `Schema inválido: ${validated.error.message}` }
        }

        if (name !== this.modelName) {
          logger.info({ primary: this.modelName, fallback: name }, 'OpenRouter: usando modelo fallback')
        }

        return { success: true, data: validated.data }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        const isRateLimit = isRateLimitError(message)

        if (isRateLimit && name === this.modelName && clients.length > 1) {
          logger.warn({ modelName: name, fallback: config.openrouter.fallbackModel }, 'OpenRouter: rate limit esgotado — tentando fallback')
          continue
        }

        logger.error({ error, modelName: name }, 'OpenRouter generateStructured falhou')
        return { success: false, error: message }
      }
    }

    return { success: false, error: 'Todos os modelos falharam' }
  }
}
