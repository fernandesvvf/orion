import type { PreferencesService } from '../../services/preferences.service.js'
import type { AgentState } from '../graph.js'
import { logger } from '../../utils/logger.js'

export function makeSavePreferencesNode(preferencesService: PreferencesService) {
  return async function savePreferencesNode(state: AgentState): Promise<Partial<AgentState>> {
    const preferences = state.extractedPreferences ?? []

    if (preferences.length === 0) {
      return { extractedPreferences: [] }
    }

    const userId = state.userId
    if (!userId) {
      logger.warn({}, 'savePreferences: userId ausente — bypass silencioso')
      return { extractedPreferences: [] }
    }

    for (const pref of preferences) {
      try {
        await preferencesService.upsertMemory(userId, pref.topic, pref.value)
        logger.debug({ userId, topic: pref.topic, value: pref.value }, 'savePreferences: preferência salva')
      } catch (err) {
        logger.error({ err, userId, topic: pref.topic }, 'savePreferences: erro ao salvar preferência — não bloqueando')
      }
    }

    return { extractedPreferences: [] }
  }
}