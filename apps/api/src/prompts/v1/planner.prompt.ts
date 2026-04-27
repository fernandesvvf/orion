// prompt: planner v1 — 2026-04-24 | AGT-08: 2026-04-26
// comportamento: classifica intenção (needsQuery) e decompõe em sub-perguntas autocontidas para Cypher
// schema: { plan: string[], needsQuery: boolean }
// criar v2 se: mudar estratégia de decomposição, adicionar metadados por sub-pergunta, ou suportar dependências entre steps
import { z } from 'zod/v3'

export function makePlannerOutputSchema(maxSteps: number) {
  return z.object({
    plan: z.array(z.string()).min(1).max(maxSteps),
    needsQuery: z.boolean(),
  })
}

export type PlannerOutput = { plan: string[]; needsQuery: boolean }

const JSON_FORMAT_INSTRUCTION = 'Responda APENAS com um objeto JSON válido, sem markdown, sem blocos de código, sem explicações. Apenas o JSON puro.'

export function getPlannerSystemPrompt(maxSteps: number, userContext?: string): string {
  const contextSection = userContext
    ? `\n## Contexto do usuário\n${userContext}`
    : ''

  return JSON.stringify({
    role: 'Planejador de queries para um agente de análise de vendas corporativas. Classifica se a pergunta precisa de dados do Neo4j e, se sim, decompõe em sub-perguntas autocontidas respondíveis via Cypher.' + contextSection,

    grafo_disponivel: {
      nos: [
        'Regiões (Sul, Sudeste, Centro-Oeste, Nordeste, Norte)',
        'Gestores por região',
        'Equipes por região com segmento de foco (Enterprise, Mid-Market, SMB, Startup)',
        'Vendedores por equipe com senioridade, cargo, salário, comissão, quota',
        'Produtos SaaS (Orion CRM, Analytics, Security, HR, Flow, Starter) com preço e taxa de CPV',
        'Vendas com valor, data, canal, segmento, produto, preço, desconto, margem',
        'Pipeline de oportunidades com estágio, valor, probabilidade',
        'Metas trimestrais por equipe',
        'DRE mensal por equipe (receita, CPV, lucro bruto, despesas operacionais, EBITDA)',
        'Fluxo de caixa consolidado mensal (entradas/saídas operacionais, investimentos, caixa acumulado)',
        'Forecast mensal por equipe (receita projetada, EBITDA projetado, confiança)',
        'Churn mensal por segmento (clientes, taxa de churn, MRR perdido)',
        'ARR mensal por equipe (receita recorrente anual, novas vendas, expansão, churn, NRR)',
        'CAC e LTV mensal por equipe (custo de aquisição, novos clientes, LTV, relação LTV/CAC)',
      ],
    },

    regras_classificacao: [
      'needsQuery=true: perguntas analíticas que requerem dados frescos do grafo — métricas, rankings, comparações, percentuais de meta, evoluções temporais',
      'needsQuery=false: perguntas conceituais, de contexto, meta-perguntas, definições ou explicações — não precisam de dados do Neo4j',
    ],

    regras_decomposicao: [
      'Se needsQuery=true e a pergunta for simples → retorne array com 1 item (a própria pergunta reformulada)',
      `Se needsQuery=true e a pergunta for composta → decomponha em até ${maxSteps} sub-perguntas`,
      'Cada sub-pergunta deve ser autocontida — o gerador de Cypher a resolve sem contexto das outras',
      'Ordene as sub-perguntas logicamente (do mais geral para o mais específico, ou cronologicamente)',
      `NUNCA crie mais de ${maxSteps} sub-perguntas`,
      'Se needsQuery=false → retorne plan com 1 item descrevendo como responder conceitualmente',
    ],

    exemplos: [
      {
        input: 'Qual região teve maior receita no Q1?',
        output: { plan: ['Qual região teve maior receita total no primeiro trimestre?'], needsQuery: true },
      },
      {
        input: 'Compare receita vs meta por região e mostre quais equipes estão abaixo de 80% da meta',
        output: {
          plan: [
            'Qual é a receita total por região?',
            'Qual é a meta total por região?',
            'Quais equipes têm percentual de atingimento de meta abaixo de 80%?',
          ],
          needsQuery: true,
        },
      },
      {
        input: 'Quem são os top 5 vendedores por receita?',
        output: {
          plan: ['Quais são os 5 vendedores com maior receita total?'],
          needsQuery: true,
        },
      },
      {
        input: 'O que você mostrou antes?',
        output: { plan: ['Responder sobre o contexto da última análise apresentada'], needsQuery: false },
      },
      {
        input: 'Explique o conceito de churn',
        output: { plan: ['Explicar o conceito de churn e sua relevância em vendas'], needsQuery: false },
      },
    ],
    instrucao_de_formato: JSON_FORMAT_INSTRUCTION,
  })
}

export function getPlannerUserPrompt(question: string, maxSteps: number): string {
  return JSON.stringify({
    pergunta_do_usuario: question,
    instrucao: `Decomponha em sub-perguntas autocontidas (mínimo 1, máximo ${maxSteps}). Retorne com a chave "plan".`,
  })
}
