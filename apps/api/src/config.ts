import { z } from 'zod/v3'

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3001),

  DATABASE_URL: z.string().url(),

  NEO4J_URI: z.string().default('bolt://localhost:7687'),
  NEO4J_USER: z.string().default('neo4j'),
  NEO4J_PASSWORD: z.string(),

  OPENROUTER_API_KEY: z.string(),
  OPENROUTER_BASE_URL: z.string().url().default('https://openrouter.ai/api/v1'),
  OPENROUTER_HTTP_REFERER: z.string().url().default('http://localhost:3000'),
  OPENROUTER_X_TITLE: z.string().default('Orion Sales Intelligence'),

  LANGSMITH_API_KEY: z.string().optional(),
  LANGSMITH_PROJECT: z.string().default('orion'),

  GUARDRAILS_MODEL: z.string().default('deepseek/deepseek-v4-flash'),
  PLANNER_MODEL: z.string().default('deepseek/deepseek-v4-flash'),
  CYPHER_MODEL: z.string().default('deepseek/deepseek-v4-flash'),
  SYNTHESIZER_MODEL: z.string().default('deepseek/deepseek-v4-flash'),
  EXTRACT_MEMORY_MODEL: z.string().default('deepseek/deepseek-v4-flash'),
  SUMMARIZATION_MODEL: z.string().default('deepseek/deepseek-v4-flash'),

  CYPHER_MAX_RETRIES: z.coerce.number().default(3),
  CYPHER_MAX_HOPS: z.coerce.number().default(3),
  PLANNER_MAX_STEPS: z.coerce.number().default(4),

  OPENROUTER_FALLBACK_MODEL: z.string().default('nvidia/nemotron-3-super-120b-a12b:free'),
  OPENROUTER_TEMPERATURE: z.coerce.number().default(0.1),
  OPENROUTER_MAX_RETRIES: z.coerce.number().default(0),
  OPENROUTER_LOG_SNIPPET_LENGTH: z.coerce.number().default(200),

  NEO4J_ENCRYPTED: z.coerce.boolean().default(false),

  API_VERSION: z.string().default('0.1.0'),
  JWT_SECRET: z.string().default('dev-jwt-secret-not-secure'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  HOST: z.string().default('0.0.0.0'),
})

const parsed = EnvSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('❌ Variáveis de ambiente inválidas:')
  console.error(parsed.error.flatten().fieldErrors)
  process.exit(1)
}

export const config = {
  env: parsed.data.NODE_ENV,
  port: parsed.data.PORT,

  db: {
    url: parsed.data.DATABASE_URL,
  },

  openrouter: {
    apiKey: parsed.data.OPENROUTER_API_KEY,
    baseUrl: parsed.data.OPENROUTER_BASE_URL,
    httpReferer: parsed.data.OPENROUTER_HTTP_REFERER,
    xTitle: parsed.data.OPENROUTER_X_TITLE,
    fallbackModel: parsed.data.OPENROUTER_FALLBACK_MODEL,
    temperature: parsed.data.OPENROUTER_TEMPERATURE,
    maxRetries: parsed.data.OPENROUTER_MAX_RETRIES,
    logSnippetLength: parsed.data.OPENROUTER_LOG_SNIPPET_LENGTH,
  },

  langsmith: {
    apiKey: parsed.data.LANGSMITH_API_KEY,
    project: parsed.data.LANGSMITH_PROJECT,
  },

  models: {
    guardrails: parsed.data.GUARDRAILS_MODEL,
    planner: parsed.data.PLANNER_MODEL,
    cypher: parsed.data.CYPHER_MODEL,
    synthesizer: parsed.data.SYNTHESIZER_MODEL,
    extractMemory: parsed.data.EXTRACT_MEMORY_MODEL,
    summarization: parsed.data.SUMMARIZATION_MODEL,
  },

  neo4j: {
    uri: parsed.data.NEO4J_URI,
    user: parsed.data.NEO4J_USER,
    password: parsed.data.NEO4J_PASSWORD,
    encrypted: parsed.data.NEO4J_ENCRYPTED,
  },

  agent: {
    cypherMaxRetries: parsed.data.CYPHER_MAX_RETRIES,
    cypherMaxHops: parsed.data.CYPHER_MAX_HOPS,
    plannerMaxSteps: parsed.data.PLANNER_MAX_STEPS,
    maxMessagesToSummarize: Number(process.env.MAX_MESSAGES_TO_SUMMARIZE ?? 6),
  },

  jwt: {
    secret: parsed.data.JWT_SECRET,
    accessExpiresIn: parsed.data.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: parsed.data.JWT_REFRESH_EXPIRES_IN,
  },

  server: {
    version: parsed.data.API_VERSION,
    host: parsed.data.HOST,
  },
} as const
