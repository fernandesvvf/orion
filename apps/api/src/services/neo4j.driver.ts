import neo4j, { type Driver } from 'neo4j-driver'
import { config } from '../config.js'
import { logger } from '../utils/logger.js'

let driver: Driver | null = null

export function getNeo4jDriver(): Driver {
  if (!driver) {
    driver = neo4j.driver(
      config.neo4j.uri,
      neo4j.auth.basic(config.neo4j.user, config.neo4j.password),
      { encrypted: config.neo4j.encrypted },
    )
  }
  return driver
}

export async function checkNeo4jHealth(): Promise<boolean> {
  const session = getNeo4jDriver().session()
  try {
    await session.run('RETURN 1')
    return true
  } catch (err) {
    logger.warn({ err }, 'Neo4j health check falhou')
    return false
  } finally {
    await session.close()
  }
}

export async function closeNeo4jDriver(): Promise<void> {
  if (driver) {
    await driver.close()
    driver = null
    logger.info('Neo4j driver fechado')
  }
}
