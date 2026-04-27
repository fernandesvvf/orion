import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import neo4jDriver from 'neo4j-driver'

describe('Neo4j Seed — queries analíticas', () => {
  let session: any
  let driver: any

  beforeAll(async () => {
    driver = neo4jDriver.driver(
      process.env.NEO4J_URI || 'bolt://localhost:7687',
      neo4jDriver.auth.basic(
        process.env.NEO4J_USER || 'neo4j',
        process.env.NEO4J_PASSWORD || 'orion_neo4j',
      ),
      { encrypted: false },
    )
    session = driver.session()
  })

  afterAll(async () => {
    if (session) await session.close()
    if (driver) await driver.close()
  })

  async function countNodes(label: string): Promise<number> {
    const result = await session.run(`MATCH (n:${label}) RETURN count(n) AS cnt`)
    return (result.records[0]!.get('cnt') as any).toNumber()
  }

  async function runQuery(cypher: string, params?: Record<string, unknown>) {
    return session.run(cypher, params)
  }

  it('tem 5 regiões', async () => {
    expect(await countNodes('Region')).toBe(5)
  })

  it('tem pelo menos 8 gestores', async () => {
    expect(await countNodes('Manager')).toBeGreaterThanOrEqual(8)
  })

  it('tem 10 equipes', async () => {
    expect(await countNodes('Team')).toBe(10)
  })

  it('tem 30 vendedores', async () => {
    expect(await countNodes('Seller')).toBe(30)
  })

  it('tem pelo menos 100 vendas', async () => {
    expect(await countNodes('Sale')).toBeGreaterThanOrEqual(100)
  })

  it('tem pelo menos 20 oportunidades em pipeline', async () => {
    expect(await countNodes('Pipeline')).toBeGreaterThanOrEqual(20)
  })

  it('tem pelo menos 50 registros DRE', async () => {
    expect(await countNodes('DreRecord')).toBeGreaterThanOrEqual(50)
  })

  it('tem pelo menos 10 registros de fluxo de caixa', async () => {
    expect(await countNodes('CashFlow')).toBeGreaterThanOrEqual(10)
  })

  it('tem pelo menos 10 registros de forecast', async () => {
    expect(await countNodes('Forecast')).toBeGreaterThanOrEqual(10)
  })

  it('tem 90 metas trimestrais (9 trimestres × 10 equipes)', async () => {
    expect(await countNodes('Goal')).toBe(90)
  })

  // ─── Relacionamentos ──────────────────────────────────────────────────

  it('cada equipe pertence a uma região', async () => {
    const result = await runQuery(
      `MATCH (r:Region)-[:HAS_TEAM]->(t:Team) RETURN count(t) AS cnt`,
    )
    expect((result.records[0]!.get('cnt') as any).toNumber()).toBe(10)
  })

  it('cada equipe tem um gestor (MANAGES)', async () => {
    const result = await runQuery(
      `MATCH (:Manager)-[:MANAGES]->(t:Team) RETURN count(t) AS cnt`,
    )
    expect((result.records[0]!.get('cnt') as any).toNumber()).toBe(10)
  })

  it('cada vendedor pertence a uma equipe', async () => {
    const result = await runQuery(
      `MATCH (:Team)-[:HAS_SELLER]->(s:Seller) RETURN count(s) AS cnt`,
    )
    expect((result.records[0]!.get('cnt') as any).toNumber()).toBe(30)
  })

  it('cada venda foi feita por um vendedor', async () => {
    const result = await runQuery(
      `MATCH (:Seller)-[:MADE]->(sa:Sale) RETURN count(sa) AS cnt`,
    )
    expect((result.records[0]!.get('cnt') as any).toNumber()).toBeGreaterThanOrEqual(100)
  })

  // ─── Queries analíticas ──────────────────────────────────────────────

  it('receita total por região em 2025', async () => {
    const result = await runQuery(`
      MATCH (r:Region)-[:HAS_TEAM]->(t:Team)-[:HAS_SELLER]->(s:Seller)-[:MADE]->(sa:Sale)
      WHERE sa.date STARTS WITH '2025'
      RETURN r.name AS region, sum(sa.value) AS totalRevenue
      ORDER BY totalRevenue DESC
    `)
    expect(result.records.length).toBeGreaterThanOrEqual(1)
    const row = result.records[0]!
    expect(row.get('region')).toBe('Sudeste')
    const revenue = Number(row.get('totalRevenue'))
    expect(revenue).toBeGreaterThan(0)
  })

  it('top 5 vendedores por receita em 2025', async () => {
    const result = await runQuery(`
      MATCH (s:Seller)-[:MADE]->(sa:Sale)
      WHERE sa.date STARTS WITH '2025'
      RETURN s.name AS name, sum(sa.value) AS totalRevenue
      ORDER BY totalRevenue DESC
      LIMIT 5
    `)
    expect(result.records.length).toBe(5)
    for (const row of result.records) {
      expect(typeof row.get('name')).toBe('string')
      expect(Number(row.get('totalRevenue'))).toBeGreaterThan(0)
    }
  })

  it('pipeline por estágio', async () => {
    const result = await runQuery(`
      MATCH (p:Pipeline)
      RETURN p.stage AS stage, count(p) AS count, sum(p.value) AS totalValue
      ORDER BY stage
    `)
    expect(result.records.length).toBeGreaterThanOrEqual(1)
    const stages = result.records.map((r: any) => r.get('stage'))
    expect(stages).toContain('Prospecção')
    expect(stages).toContain('Negociação')
  })

  it('DRE consolidado por mês em 2025', async () => {
    const result = await runQuery(`
      MATCH (d:DreRecord)
      WHERE d.period STARTS WITH '2025'
      RETURN d.period AS period, sum(d.revenue) AS revenue, sum(d.ebitda) AS ebitda
      ORDER BY period
    `)
    expect(result.records.length).toBe(12)
  })

  it('fluxo de caixa acumulado no fim do período', async () => {
    const result = await runQuery(`
      MATCH (c:CashFlow)
      RETURN c.period AS period, c.accumulatedCash AS cash
      ORDER BY c.period DESC
      LIMIT 1
    `)
    expect(result.records.length).toBe(1)
    const cash = Number(result.records[0]!.get('cash'))
    expect(cash).toBeGreaterThan(0)
  })

  it('forecast de EBITDA para maio de 2026', async () => {
    const result = await runQuery(`
      MATCH (f:Forecast)
      WHERE f.period = '2026-05'
      RETURN f.period AS period, f.teamId AS team, f.projectedEbitda AS ebitda, f.confidence AS confidence
      ORDER BY ebitda DESC
    `)
    expect(result.records.length).toBe(10)
  })

  it('equipes abaixo de 80% da meta no Q1 2026', async () => {
    const goalsResult = await runQuery(`
      MATCH (t:Team)-[:HAS_GOAL]->(g:Goal)
      WHERE g.period = '2026-Q1'
      RETURN t.id AS teamId, t.name AS teamName, g.target AS target
    `)
    expect(goalsResult.records.length).toBe(10)

    const below80: string[] = []
    for (const row of goalsResult.records) {
      const teamId = row.get('teamId')
      const teamName = row.get('teamName')
      const target = Number(row.get('target'))

      const salesResult = await runQuery(
        `MATCH (t:Team {id: $teamId})-[:HAS_SELLER]->(:Seller)-[:MADE]->(sa:Sale)
         WHERE sa.date >= '2026-01-01' AND sa.date < '2026-04-01'
         RETURN sum(sa.value) AS achieved`,
        { teamId },
      )
      const achieved = Number(salesResult.records[0]!.get('achieved'))
      const pct = target > 0 ? achieved / target : 0
      if (pct < 0.8) below80.push(teamName)
    }

    expect(below80.length).toBeGreaterThanOrEqual(1)
  })

  it('tem mais de 3000 nós no total', async () => {
    const result = await runQuery('MATCH (n) RETURN count(n) AS count')
    const total = Number(result.records[0]!.get('count'))
    expect(total).toBeGreaterThanOrEqual(3000)
  })
})