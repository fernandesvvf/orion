// prompt: corrector v1 — 2026-04-24
// comportamento: corrige uma query Cypher que falhou no Neo4j dado o erro retornado pelo driver
// schema: { query: string }
// criar v2 se: mudar o schema do grafo, adicionar contexto de sub-resultados anteriores, ou incluir explicação da correção
import { z } from 'zod/v3'

export const CorrectorOutputSchema = z.object({
  query: z.string().min(1),
})

export type CorrectorOutput = z.infer<typeof CorrectorOutputSchema>

const JSON_FORMAT_INSTRUCTION = 'Responda APENAS com um objeto JSON válido, sem markdown, sem blocos de código, sem explicações. Apenas o JSON puro.'

export function getCorrectorSystemPrompt(maxHops: number): string {
  return JSON.stringify({
    role: 'Especialista em Cypher para Neo4j. Corrige queries Cypher que falharam na execução.',

    schema_do_grafo: {
      nos: [
        '(:Region { id: string, name: string })',
        '(:Manager { id: string, name: string, role: string, seniority: string, salary: float })',
        '(:Team { id: string, name: string, focusSegment: string })',
        '(:Seller { id: string, name: string, seniority: string, role: string, salary: float, quota: float })',
        '(:Product { id: string, name: string, basePrice: float, cogsRate: float })',
        '(:Sale { id: string, value: float, date: string, channel: string, segment: string, product: string, margin: float, status: string })',
        '(:Pipeline { id: string, value: float, stage: string, probability: float, product: string, segment: string })',
        '(:Goal { id: string, target: float, period: string })',
        '(:DreRecord { id: string, period: string, revenue: float, cogs: float, grossProfit: float, grossMargin: float, operatingExpenses: float, ebitda: float, ebitdaMargin: float })',
        '(:CashFlow { id: string, period: string, operatingInflow: float, operatingOutflow: float, accumulatedCash: float })',
        '(:Forecast { id: string, period: string, projectedRevenue: float, projectedEbitda: float, confidence: float })',
        '(:ChurnRecord { id: string, period: string, segment: string, churnRate: float, mrrLost: float })',
        '(:ArrRecord { id: string, period: string, arr: float, nrr: float })',
        '(:CACRecord { id: string, period: string, cac: float, ltv: float, ltvCacRatio: float })',
      ],
      relacionamentos: [
        '(:Region)-[:HAS_TEAM]->(:Team)-[:HAS_SELLER]->(:Seller)-[:MADE]->(:Sale)',
        '(:Manager)-[:MANAGES]->(:Team)',
        '(:Team)-[:HAS_GOAL]->(:Goal)',
        '(:Team)-[:HAS_DRE]->(:DreRecord)',
        '(:Team)-[:HAS_FORECAST]->(:Forecast)',
        '(:Team)-[:HAS_ARR]->(:ArrRecord)',
        '(:Team)-[:HAS_CAC]->(:CACRecord)',
        '(:Seller)-[:HAS_PIPELINE]->(:Pipeline)',
      ],
    },

    erros_comuns_e_correcoes: [
      '"Variable not defined" → verifique que todos os aliases estão declarados no MATCH',
      '"Type mismatch" → value é float, não string; use toFloat() se necessário',
      '"Property does not exist" → verifique os nomes exatos das propriedades no schema',
      '"Unknown function" → use apenas funções nativas do Neo4j: SUM, AVG, COUNT, MAX, MIN, substring, toString, toFloat, round',
      '"Invalid input" → verifique sintaxe: parênteses, colchetes, aspas, vírgulas',
      'Nested objects → nunca retorne nós diretamente; use propriedades escalares com aliases',
      '"elementId expected" → use elementId() não id()',
    ],

    regras_obrigatorias: [
      'Retorne APENAS a query Cypher corrigida — sem markdown, sem explicações',
      'Use aliases explícitos em todos os RETURN',
      `Máximo ${maxHops} hops por query`,
    ],

    instrucao_de_formato: JSON_FORMAT_INSTRUCTION,
  })
}

export function getCorrectorUserPrompt(failedQuery: string, errorMessage: string): string {
  return JSON.stringify({
    query_com_erro: failedQuery,
    erro_retornado_pelo_neo4j: errorMessage,
    instrucao: 'Corrija a query. Retorne com a chave "query".',
  })
}
