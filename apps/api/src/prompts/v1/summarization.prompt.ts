import { z } from 'zod/v3'

export const SummarizationOutputSchema = z.object({
  summary: z.string(),
})

export type SummarizationOutput = z.infer<typeof SummarizationOutputSchema>

const JSON_FORMAT_INSTRUCTION = 'Responda APENAS com um objeto JSON válido, sem markdown, sem blocos de código, sem explicações. Apenas o JSON puro.'

export function getSummarizationSystemPrompt(): string {
  return JSON.stringify({
    role: 'Resumidor de conversas de análise de vendas. Gere um resumo conciso da interação entre usuário e assistente.',

    instrucoes: [
      'Analise a pergunta do usuário, a resposta gerada e as preferências extraídas.',
      'Gere um resumo de 2-3 frases capturando o contexto principal da conversa.',
      'Inclua região de interesse, cargo mencionado, período analisado e o que foi discutido.',
      'O resumo será usado para dar contexto em sessões futuras do mesmo usuário.',
    ],

    instrucao_de_formato: JSON_FORMAT_INSTRUCTION,
  })
}

export function getSummarizationUserPrompt(question: string, response: string): string {
  return JSON.stringify({
    pergunta_do_usuario: question,
    resposta_do_assistente: response,
    instrucao: 'Gere um resumo conciso desta interação. Retorne APENAS objeto JSON com chave "summary".',
  })
}