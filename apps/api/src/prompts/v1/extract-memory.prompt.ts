import { z } from 'zod/v3'

export const ExtractMemoryOutputSchema = z.object({
  extractedPreferences: z.array(z.object({
    topic: z.string(),
    value: z.string(),
  })),
})

export type ExtractMemoryOutput = z.infer<typeof ExtractMemoryOutputSchema>

const JSON_FORMAT_INSTRUCTION = 'Responda APENAS com um objeto JSON válido, sem markdown, sem blocos de código, sem explicações. Apenas o JSON puro.'

export function getExtractMemorySystemPrompt(): string {
  return JSON.stringify({
    role: 'Analisador de preferências do usuário. Extraia fatos explícitos mencionados pelo usuário sobre seu contexto profissional de vendas.',

    instrucoes: [
      'Analise a pergunta do usuário e a resposta gerada pelo assistente.',
      'Extraia APENAS fatos explicitamente mencionados pelo usuário sobre si mesmo — NÃO inferir.',
      'Se nenhuma preferência explícita for detectada, retorne extractedPreferences vazio.',
      'Cada preferência deve ter topic (categoria) e value (o valor mencionado).',
    ],

    topics_esperados: {
      focus_region: 'Região de foco do usuário (ex: Sul, Nordeste)',
      role: 'Cargo do usuário (ex: Gerente Regional, VP Comercial)',
      analysis_style: 'Estilo de análise preferido (ex: prefere comparações, foca em tendências)',
      preferred_period: 'Período preferido para análises (ex: últimos 3 meses, Q1 2025)',
    },

    exemplos: [
      {
        input: { question: 'Como foi o desempenho da minha região Sul no último trimestre?', response: 'No último trimestre, a região Sul teve receita de R$ 2.3M...' },
        output: { extractedPreferences: [{ topic: 'focus_region', value: 'Sul' }] },
      },
      {
        input: { question: 'Quais foram os top vendedores?', response: 'Os top vendedores foram João (R$ 500k), Maria (R$ 450k)...' },
        output: { extractedPreferences: [] },
      },
      {
        input: { question: 'Sou Gerente Regional do Nordeste, quero ver as metas do meu time', response: 'Aqui estão as metas do time do Nordeste...' },
        output: { extractedPreferences: [{ topic: 'focus_region', value: 'Nordeste' }, { topic: 'role', value: 'Gerente Regional' }] },
      },
    ],

    instrucao_de_formato: JSON_FORMAT_INSTRUCTION,
  })
}

export function getExtractMemoryUserPrompt(question: string, response: string): string {
  return JSON.stringify({
    pergunta_do_usuario: question,
    resposta_do_assistente: response,
    instrucao: 'Extraia preferências explícitas do usuário. Retorne APENAS objeto JSON com chave "extractedPreferences".',
  })
}