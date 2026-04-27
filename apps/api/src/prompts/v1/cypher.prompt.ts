// prompt: cypher v1 — 2026-04-24
// comportamento: gera query Cypher para o grafo Orion Sales a partir de uma sub-pergunta em linguagem natural
// schema: { query: string }
// criar v2 se: mudar o schema do grafo Neo4j, adicionar suporte a parâmetros nomeados, ou mudar regras de sintaxe Cypher
import { z } from 'zod/v3'

export const CypherOutputSchema = z.object({
  query: z.string().min(1),
})

export type CypherOutput = z.infer<typeof CypherOutputSchema>

const graphSchema = {
  nos: [
    '(:Region { id: string, name: string }) — name: "Sudeste"|"Sul"|"Centro-Oeste"|"Nordeste"|"Norte"',
    '(:Manager { id: string, name: string, role: string, seniority: string, salary: float, hiredAt: string })',
    '(:Team { id: string, name: string, focusSegment: string }) — focusSegment: "Enterprise"|"Mid-Market"|"SMB"|"Startup"',
    '(:Seller { id: string, name: string, seniority: string, role: string, salary: float, hiredAt: string, commissionRate: float, quota: float })',
    '(:Product { id: string, name: string, basePrice: float, annual: boolean, cogsRate: float }) — name: "Orion CRM Enterprise"|"Orion Analytics Pro"|"Orion Security Suite"|"Orion HR Cloud"|"Orion Flow"|"Orion Starter"',
    '(:Sale { id: string, value: float, date: string(ISO), channel: string, segment: string, product: string, productPrice: float, discount: float, margin: float, status: string }) — channel: "Direto"|"Parceiro"|"Online"|"Inside Sales"|"Marketplace" — segment: "Enterprise"|"Mid-Market"|"SMB"|"Startup" — margin é a margem bruta da venda (ex: 0.55 = 55%)',
    '(:Pipeline { id: string, value: float, expectedClose: string(ISO), stage: string, probability: float, product: string, segment: string, createdAt: string(ISO) }) — stage: "Prospecção"|"Qualificação"|"Proposta"|"Negociação"|"Fechamento"',
    '(:Goal { id: string, target: float, period: string }) — period: "YYYY-QN" ex "2025-Q1"',
    '(:DreRecord { id: string, period: string, revenue: float, cogs: float, grossProfit: float, grossMargin: float, operatingExpenses: float, ebitda: float, ebitdaMargin: float }) — period: "YYYY-MM" — DRE mensal por equipe',
    '(:CashFlow { id: string, period: string, operatingInflow: float, operatingOutflow: float, operatingNet: float, investments: float, financing: float, netCashFlow: float, accumulatedCash: float }) — fluxo de caixa consolidado mensal',
    '(:Forecast { id: string, period: string, projectedRevenue: float, projectedCogs: float, projectedEbitda: float, confidence: float }) — projeções mensais (mai-jul/2026) por equipe',
    '(:ChurnRecord { id: string, period: string, segment: string, product: string, productPrice: float, customersStart: int, customersLost: int, churnRate: float, mrrLost: float }) — churn mensal por segmento',
    '(:ArrRecord { id: string, period: string, arr: float, newArr: float, expansionArr: float, churnedArr: float, netNewArr: float, nrr: float }) — ARR mensal por equipe',
    '(:CACRecord { id: string, period: string, totalSalesCost: float, totalMarketingCost: float, newCustomers: int, cac: float, avgRevenuePerCustomer: float, grossMargin: float, ltv: float, ltvCacRatio: float }) — CAC/LTV mensal por equipe',
  ],
  relacionamentos: [
    '(:Region)-[:HAS_MANAGER]->(:Manager) — gestor alocado na região',
    '(:Region)-[:HAS_TEAM]->(:Team) — equipe pertence à região',
    '(:Manager)-[:MANAGES]->(:Team) — gestor gerencia a equipe',
    '(:Team)-[:HAS_SELLER]->(:Seller) — vendedor na equipe',
    '(:Seller)-[:MADE]->(:Sale) — venda realizada pelo vendedor',
    '(:Seller)-[:HAS_PIPELINE]->(:Pipeline) — oportunidade no pipeline do vendedor',
    '(:Team)-[:HAS_GOAL]->(:Goal) — meta da equipe',
    '(:Team)-[:HAS_DRE]->(:DreRecord) — DRE mensal da equipe',
    '(:Team)-[:HAS_FORECAST]->(:Forecast) — forecast da equipe',
    '(:Team)-[:HAS_ARR]->(:ArrRecord) — ARR mensal da equipe',
    '(:Team)-[:HAS_CAC]->(:CACRecord) — CAC/LTV mensal da equipe',
  ],
}

function makeCypherRules(maxHops: number) {
  return [
    'Use elementId() para identificar nós — nunca use id() interno do Neo4j',
    'Sempre use aliases explícitos: RETURN r.name AS region, SUM(s.value) AS totalRevenue',
    'Nunca retorne objetos aninhados — use propriedades escalares',
    `Máximo ${maxHops} hops por query`,
    'Para agregações por mês: substring(s.date, 0, 7) AS month',
    'Q1: s.date >= "YYYY-01-01" AND s.date <= "YYYY-03-31"',
    'Q2: s.date >= "YYYY-04-01" AND s.date <= "YYYY-06-30"',
    'Q3: s.date >= "YYYY-07-01" AND s.date <= "YYYY-09-30"',
    'Q4: s.date >= "YYYY-10-01" AND s.date <= "YYYY-12-31"',
    'Para agrupar por trimestre (quarter): use CASE com substring(s.date, 5, 2) — NUNCA use funções date.quarter() ou apoc.date — elas não existem nesta versão',
    'Retorne APENAS a query Cypher — sem markdown, sem explicações, sem blocos de código',
  ]
}

const JSON_FORMAT_INSTRUCTION = 'Responda APENAS com um objeto JSON válido, sem markdown, sem blocos de código, sem explicações. Apenas o JSON puro.'

export function getCypherSystemPrompt(maxHops: number): string {
  return JSON.stringify({
    role: 'Especialista em Cypher para Neo4j. Gera queries para análise de dados de vendas corporativas.',

    schema_do_grafo: graphSchema,

    regras_obrigatorias: makeCypherRules(maxHops),

    exemplos: [
      {
        pergunta: 'Qual região teve maior receita total?',
        query: 'MATCH (r:Region)-[:HAS_TEAM]->(:Team)-[:HAS_SELLER]->(:Seller)-[:MADE]->(s:Sale) RETURN r.name AS region, SUM(s.value) AS totalRevenue ORDER BY totalRevenue DESC LIMIT 1',
      },
      {
        pergunta: 'Quais vendedores estão abaixo de 70% da meta?',
        query: 'MATCH (t:Team)-[:HAS_SELLER]->(sel:Seller)-[:MADE]->(s:Sale) MATCH (t)-[:HAS_GOAL]->(g:Goal) WITH sel.name AS seller, SUM(s.value) AS revenue, SUM(g.target) AS target WHERE revenue / target < 0.7 RETURN seller, revenue, target, round(revenue / target * 100, 1) AS achievementPct ORDER BY achievementPct ASC',
      },
      {
        pergunta: 'Qual canal de venda tem maior receita no segmento Enterprise?',
        query: 'MATCH (:Seller)-[:MADE]->(s:Sale) WHERE s.segment = "Enterprise" RETURN s.channel AS channel, SUM(s.value) AS totalRevenue ORDER BY totalRevenue DESC',
      },
      {
        pergunta: 'Mostre a evolução mensal de receita em 2025',
        query: 'MATCH (:Seller)-[:MADE]->(s:Sale) WHERE s.date >= "2025-01-01" AND s.date <= "2025-12-31" RETURN substring(s.date, 0, 7) AS month, SUM(s.value) AS totalRevenue ORDER BY month ASC',
      },
      {
        pergunta: 'Quais são os top 5 produtos por receita?',
        query: 'MATCH (:Seller)-[:MADE]->(s:Sale) RETURN s.product AS product, SUM(s.value) AS totalRevenue ORDER BY totalRevenue DESC LIMIT 5',
      },
      {
        pergunta: 'Qual trimestre teve maior receita em 2025?',
        query: 'MATCH (:Seller)-[:MADE]->(s:Sale) WHERE s.date >= "2025-01-01" AND s.date <= "2025-12-31" WITH s, CASE WHEN substring(s.date, 5, 2) IN ["01","02","03"] THEN "Q1" WHEN substring(s.date, 5, 2) IN ["04","05","06"] THEN "Q2" WHEN substring(s.date, 5, 2) IN ["07","08","09"] THEN "Q3" ELSE "Q4" END AS quarter RETURN quarter, SUM(s.value) AS totalRevenue ORDER BY totalRevenue DESC',
      },
      {
        pergunta: 'Compare receita Q1 vs Q4 por equipe em 2025',
        query: 'MATCH (t:Team)-[:HAS_SELLER]->(:Seller)-[:MADE]->(s:Sale) WITH t.name AS team, s, CASE WHEN substring(s.date, 5, 2) IN ["01","02","03"] THEN "Q1" WHEN substring(s.date, 5, 2) IN ["10","11","12"] THEN "Q4" ELSE null END AS quarter WHERE quarter IS NOT NULL RETURN team, quarter, SUM(s.value) AS totalRevenue ORDER BY team, quarter',
      },
    ],
    instrucao_de_formato: JSON_FORMAT_INSTRUCTION,
  })
}

export function getCypherUserPrompt(subQuestion: string, queryError?: string): string {
  if (queryError) {
    return JSON.stringify({
      sub_pergunta: subQuestion,
      erro_da_query_anterior: queryError,
      instrucao: 'Gere uma nova query Cypher corrigida. Retorne com a chave "query".',
    })
  }

  return JSON.stringify({
    sub_pergunta: subQuestion,
    instrucao: 'Gere a query Cypher para responder esta sub-pergunta. Retorne com a chave "query".',
  })
}
