import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { PreferencesService } from '../../../services/preferences.service.js'

vi.mock('../../../utils/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

import { makeSavePreferencesNode } from '../save-preferences.node.js'

describe('savePreferencesNode (MEM-06)', () => {
  const mockUpsertMemory = vi.fn()
  const mockPreferencesService = {
    upsertMemory: mockUpsertMemory,
  } as unknown as PreferencesService

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('persiste cada preferência via upsertMemory quando há extractedPreferences', async () => {
    mockUpsertMemory.mockResolvedValue(undefined)

    const node = makeSavePreferencesNode(mockPreferencesService)
    const result = await node({
      userId: 'user-1',
      extractedPreferences: [
        { topic: 'focus_region', value: 'Sul' },
        { topic: 'role', value: 'Gerente Regional' },
      ],
    } as any)

    expect(mockUpsertMemory).toHaveBeenCalledTimes(2)
    expect(mockUpsertMemory).toHaveBeenCalledWith('user-1', 'focus_region', 'Sul')
    expect(mockUpsertMemory).toHaveBeenCalledWith('user-1', 'role', 'Gerente Regional')
    // Deve limpar extractedPreferences no retorno
    expect(result.extractedPreferences).toEqual([])
  })

  it('faz bypass silencioso quando extractedPreferences está vazio', async () => {
    const node = makeSavePreferencesNode(mockPreferencesService)
    const result = await node({ userId: 'user-1', extractedPreferences: [] } as any)

    expect(mockUpsertMemory).not.toHaveBeenCalled()
    expect(result.extractedPreferences).toEqual([])
  })

  it('faz bypass silencioso quando extractedPreferences é undefined', async () => {
    const node = makeSavePreferencesNode(mockPreferencesService)
    const result = await node({ userId: 'user-1' } as any)

    expect(mockUpsertMemory).not.toHaveBeenCalled()
    expect(result.extractedPreferences).toEqual([])
  })

  it('faz bypass quando userId está ausente', async () => {
    const node = makeSavePreferencesNode(mockPreferencesService)
    const result = await node({
      extractedPreferences: [{ topic: 'focus_region', value: 'Sul' }],
    } as any)

    expect(mockUpsertMemory).not.toHaveBeenCalled()
    expect(result.extractedPreferences).toEqual([])
  })

  it('não propaga exceção quando upsertMemory falha', async () => {
    mockUpsertMemory.mockRejectedValue(new Error('DB error'))

    const node = makeSavePreferencesNode(mockPreferencesService)
    const result = await node({
      userId: 'user-1',
      extractedPreferences: [{ topic: 'focus_region', value: 'Sul' }],
    } as any)

    expect(mockUpsertMemory).toHaveBeenCalledTimes(1)
    expect(result.extractedPreferences).toEqual([])
  })
})