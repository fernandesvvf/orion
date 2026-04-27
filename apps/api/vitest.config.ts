import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: 'postgresql://orion:orion@localhost:5433/orion_dev',
      NEO4J_PASSWORD: 'orion_neo4j',
      OPENROUTER_API_KEY: 'sk-or-v1-test',
    },
    setupFiles: ['dotenv/config'],
  },
})