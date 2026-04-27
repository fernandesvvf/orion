import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { OpenRouterService } from '../../../services/openrouter.service.js'

vi.mock('../../../utils/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

import { makePlannerNode } from '../planner.node.js'

describe('plannerNode — intent classifier (AGT-08)', () => {
  const mockGenerateStructured = vi.fn()
  const mockLlm = { generateStructured: mockGenerateStructured } as unknown as OpenRouterService

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sets needsQuery=true for analytical question requiring data', async () => {
    mockGenerateStructured.mockResolvedValue({
      success: true,
      data: { plan: ['Qual região teve maior receita no Q1?'], needsQuery: true },
    })

    const plannerNode = makePlannerNode(mockLlm, 4)
    const result = await plannerNode({ question: 'Qual região teve maior receita no Q1?' })

    expect(result.needsQuery).toBe(true)
    expect(result.queryPlan).toEqual(['Qual região teve maior receita no Q1?'])
  })

  it('sets needsQuery=false for contextual/conceptual question', async () => {
    mockGenerateStructured.mockResolvedValue({
      success: true,
      data: { plan: ['Responder sobre o conceito de churn'], needsQuery: false },
    })

    const plannerNode = makePlannerNode(mockLlm, 4)
    const result = await plannerNode({ question: 'O que é churn?' })

    expect(result.needsQuery).toBe(false)
  })

  it('defaults needsQuery=true when LLM fails (fail-safe)', async () => {
    mockGenerateStructured.mockResolvedValue({ success: false, error: 'LLM timeout' })

    const plannerNode = makePlannerNode(mockLlm, 4)
    const result = await plannerNode({ question: 'Qual a receita total?' })

    expect(result.needsQuery).toBe(true)
    expect(result.queryPlan).toEqual(['Qual a receita total?'])
  })

  it('defaults needsQuery=true when LLM throws (fail-safe)', async () => {
    mockGenerateStructured.mockRejectedValue(new Error('Network error'))

    const plannerNode = makePlannerNode(mockLlm, 4)
    const result = await plannerNode({ question: 'Qual a receita total?' })

    expect(result.needsQuery).toBe(true)
    expect(result.queryPlan).toEqual(['Qual a receita total?'])
  })
})
