import neo4j from 'neo4j-driver'

const URI = 'bolt://localhost:7688'
const USER = 'neo4j'
const PASS = 'orion_neo4j'

console.log('Testando conexão Neo4j em', URI)

const driver = neo4j.driver(URI, neo4j.auth.basic(USER, PASS), {
  encrypted: false,
  connectionTimeout: 10000,
  maxConnectionLifetime: 60000,
})

try {
  await driver.verifyConnectivity()
  console.log('✅ Conexão OK')

  const session = driver.session()
  const result = await session.run('RETURN 1 AS ok')
  console.log('✅ Query OK:', result.records[0]?.get('ok'))
  await session.close()
} catch (err) {
  console.error('❌ Erro:', err)
} finally {
  await driver.close()
}
