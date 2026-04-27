import { getNeo4jDriver, closeNeo4jDriver } from './neo4j.driver.js'
import { logger } from '../utils/logger.js'

export class Neo4jService {
  async runQuery(
    cypher: string,
    params: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>[]> {
    const session = getNeo4jDriver().session()
    try {
      const result = await session.run(cypher, params)
      return result.records.map((record) => record.toObject())
    } catch (err) {
      logger.error({ err, cypher }, 'Neo4j: falha ao executar query')
      throw err
    } finally {
      await session.close()
    }
  }

  async checkHealth(): Promise<boolean> {
    try {
      await this.runQuery('RETURN 1')
      return true
    } catch (err) {
      logger.warn({ err }, 'Neo4j health check falhou')
      return false
    }
  }

  async close(): Promise<void> {
    return closeNeo4jDriver()
  }
}
