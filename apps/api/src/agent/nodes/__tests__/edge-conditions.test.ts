import { describe, it, expect } from 'vitest'
import { routeAfterPlanner, routeAfterExtract, routeAfterSavePreferences } from '../edge-conditions.js'
import type { AgentState } from '../../graph.js'

describe('routeAfterPlanner (AGT-08)', () => {
  it('routes to cypher when needsQuery=true', () => {
    const state = { question: 'Qual a receita total?', needsQuery: true } as AgentState
    expect(routeAfterPlanner(state)).toBe('cypher')
  })

  it('routes to synthesizer when needsQuery=false', () => {
    const state = { question: 'O que é churn?', needsQuery: false } as AgentState
    expect(routeAfterPlanner(state)).toBe('synthesizer')
  })

  it('defaults to cypher when needsQuery is undefined (fail-safe)', () => {
    const state = { question: 'Pergunta sem classificação' } as AgentState
    expect(routeAfterPlanner(state)).toBe('cypher')
  })
})

describe('routeAfterExtract (MEM-05/06)', () => {
  it('routes to savePreferences when extractedPreferences has items', () => {
    const state = {
      extractedPreferences: [{ topic: 'focus_region', value: 'Sul' }],
    } as AgentState
    expect(routeAfterExtract(state)).toBe('savePreferences')
  })

  it('routes to summarize when no prefs but needsSummarization=true', () => {
    const state = {
      extractedPreferences: [],
      needsSummarization: true,
    } as AgentState
    expect(routeAfterExtract(state)).toBe('summarize')
  })

  it('routes to end when no prefs and no summarization needed', () => {
    const state = {
      extractedPreferences: [],
      needsSummarization: false,
    } as AgentState
    expect(routeAfterExtract(state)).toBe('end')
  })

  it('routes to end when extractedPreferences is undefined', () => {
    const state = {} as AgentState
    expect(routeAfterExtract(state)).toBe('end')
  })

  it('routes to savePreferences when both prefs and needsSummarization=true', () => {
    const state = {
      extractedPreferences: [{ topic: 'role', value: 'Gerente' }],
      needsSummarization: true,
    } as AgentState
    // savePreferences tem prioridade, summarize vem depois via routeAfterSavePreferences
    expect(routeAfterExtract(state)).toBe('savePreferences')
  })
})

describe('routeAfterSavePreferences (MEM-06)', () => {
  it('routes to summarize when needsSummarization=true', () => {
    const state = { needsSummarization: true } as AgentState
    expect(routeAfterSavePreferences(state)).toBe('summarize')
  })

  it('routes to end when needsSummarization=false', () => {
    const state = { needsSummarization: false } as AgentState
    expect(routeAfterSavePreferences(state)).toBe('end')
  })

  it('routes to end when needsSummarization is undefined', () => {
    const state = {} as AgentState
    expect(routeAfterSavePreferences(state)).toBe('end')
  })
})