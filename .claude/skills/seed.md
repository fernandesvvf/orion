# Skill: seed

> Use quando: popular o Neo4j com dados fictícios de vendas ou o PostgreSQL via Prisma seed.

---

## Modelo do grafo Neo4j

```
(:Region { id, name, country })
  -[:HAS_TEAM]→
(:Team { id, name })
  -[:HAS_SELLER]→
(:Seller { id, name, email })
  -[:MADE_SALE]→
(:Sale { id, amount, date, quarter, year, month })
  -[:FOR_PRODUCT]→
(:Product { id, name, category, unitPrice })

(:Sale)-[:VIA_CHANNEL]→(:Channel { id, name })
(:Sale)-[:FOR_SEGMENT]→(:Segment { id, name })
(:Team)-[:HAS_GOAL]→(:Goal { id, amount, period, quarter, year })
```

---

## Dados de referência — usar consistentemente

```typescript
const regions = [
  { id: 'r1', name: 'Sul', country: 'Brasil' },
  { id: 'r2', name: 'Sudeste', country: 'Brasil' },
  { id: 'r3', name: 'Nordeste', country: 'Brasil' },
  { id: 'r4', name: 'Centro-Oeste', country: 'Brasil' },
  { id: 'r5', name: 'Norte', country: 'Brasil' },
]

const channels = [
  { id: 'ch1', name: 'online' },
  { id: 'ch2', name: 'presencial' },
  { id: 'ch3', name: 'parceiro' },
]

const segments = [
  { id: 'seg1', name: 'enterprise' },
  { id: 'seg2', name: 'mid-market' },
  { id: 'seg3', name: 'SMB' },
]

const categories = ['Software', 'Hardware', 'Serviços', 'Consultoria']

const quarters = ['Q1', 'Q2', 'Q3', 'Q4']
```

---

## Template do seed Neo4j

```typescript
// apps/api/src/scripts/seed-neo4j.ts
import neo4j from 'neo4j-driver'
import { randomUUID } from 'crypto'
import { config } from '../config'

const driver = neo4j.driver(config.neo4j.uri, neo4j.auth.basic(config.neo4j.user, config.neo4j.password))

async function seed() {
  const session = driver.session()
  try {
    // Limpa dados anteriores
    await session.run('MATCH (n) DETACH DELETE n')

    // Cria canais e segmentos (únicos)
    for (const ch of channels) {
      await session.run('CREATE (:Channel $props)', { props: ch })
    }
    for (const seg of segments) {
      await session.run('CREATE (:Segment $props)', { props: seg })
    }

    // Cria regiões, equipes, vendedores e vendas
    for (const region of regions) {
      await session.run('CREATE (:Region $props)', { props: region })

      // 2 equipes por região
      for (let t = 0; t < 2; t++) {
        const teamId = randomUUID()
        const teamName = `Equipe ${region.name} ${t + 1}`
        await session.run(
          `MATCH (r:Region {id: $regionId})
           CREATE (t:Team {id: $teamId, name: $teamName})
           CREATE (r)-[:HAS_TEAM]->(t)`,
          { regionId: region.id, teamId, teamName }
        )

        // Meta por quarter
        for (const q of quarters) {
          const goalId = randomUUID()
          const amount = 200000 + Math.random() * 300000
          await session.run(
            `MATCH (t:Team {id: $teamId})
             CREATE (g:Goal {id: $goalId, amount: $amount, quarter: $quarter, year: 2025, period: $period})
             CREATE (t)-[:HAS_GOAL]->(g)`,
            { teamId, goalId, amount, quarter: q, period: `${q}-2025` }
          )
        }

        // 3 vendedores por equipe
        for (let s = 0; s < 3; s++) {
          const sellerId = randomUUID()
          const sellerName = `Vendedor ${teamName} ${s + 1}`
          await session.run(
            `MATCH (t:Team {id: $teamId})
             CREATE (v:Seller {id: $sellerId, name: $sellerName, email: $email})
             CREATE (t)-[:HAS_SELLER]->(v)`,
            { teamId, sellerId, sellerName, email: `vendedor${sellerId.slice(0,6)}@orion.com` }
          )

          // 20 vendas por vendedor distribuídas no ano
          for (let i = 0; i < 20; i++) {
            const saleId = randomUUID()
            const month = (i % 12) + 1
            const quarter = month <= 3 ? 'Q1' : month <= 6 ? 'Q2' : month <= 9 ? 'Q3' : 'Q4'
            const amount = 5000 + Math.random() * 95000
            const channel = channels[Math.floor(Math.random() * channels.length)]
            const segment = segments[Math.floor(Math.random() * segments.length)]
            const productId = `prod-${Math.floor(Math.random() * 8) + 1}`

            await session.run(
              `MATCH (v:Seller {id: $sellerId}), (ch:Channel {id: $channelId}), (seg:Segment {id: $segmentId})
               OPTIONAL MATCH (p:Product {id: $productId})
               CREATE (s:Sale {id: $saleId, amount: $amount, date: $date, quarter: $quarter, year: 2025, month: $month})
               CREATE (v)-[:MADE_SALE]->(s)
               CREATE (s)-[:VIA_CHANNEL]->(ch)
               CREATE (s)-[:FOR_SEGMENT]->(seg)
               FOREACH (_ IN CASE WHEN p IS NOT NULL THEN [1] ELSE [] END | CREATE (s)-[:FOR_PRODUCT]->(p))`,
              {
                sellerId, channelId: channel.id, segmentId: segment.id,
                productId, saleId, amount, date: `2025-${String(month).padStart(2,'0')}-15`,
                quarter, month
              }
            )
          }
        }
      }
    }

    console.log('✅ Neo4j seed concluído')
  } finally {
    await session.close()
    await driver.close()
  }
}

seed().catch(console.error)
```

---

## Produtos — criar separadamente antes das vendas

```typescript
const products = [
  { id: 'prod-1', name: 'Orion Analytics Pro', category: 'Software', unitPrice: 15000 },
  { id: 'prod-2', name: 'Orion Data Hub', category: 'Software', unitPrice: 8000 },
  { id: 'prod-3', name: 'Servidor Edge X1', category: 'Hardware', unitPrice: 45000 },
  { id: 'prod-4', name: 'Servidor Edge X2', category: 'Hardware', unitPrice: 78000 },
  { id: 'prod-5', name: 'Implementação Básica', category: 'Serviços', unitPrice: 12000 },
  { id: 'prod-6', name: 'Implementação Enterprise', category: 'Serviços', unitPrice: 35000 },
  { id: 'prod-7', name: 'Consultoria Estratégica', category: 'Consultoria', unitPrice: 25000 },
  { id: 'prod-8', name: 'Consultoria Técnica', category: 'Consultoria', unitPrice: 18000 },
]
```

---

## Executar seed

```bash
# PostgreSQL (via Prisma)
cd apps/api && npx prisma db seed

# Neo4j
cd apps/api && npx tsx src/scripts/seed-neo4j.ts
```

---

## Checklist de conclusão

- [ ] `MATCH (n) DETACH DELETE n` executado antes de inserir (evita duplicatas)
- [ ] Dados distribuídos entre todos os quarters (Q1–Q4)
- [ ] Variação realista nos valores (não todos iguais)
- [ ] Metas definidas para todas as equipes (permite comparação meta vs realizado)
- [ ] Pelo menos uma região com performance claramente abaixo (para demo interessante)
