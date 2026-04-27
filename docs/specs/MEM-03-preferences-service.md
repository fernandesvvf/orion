---
id: MEM-03
tipo: Backend
prioridade: Alta
status: Pendente
depende_de: MEM-02
---

# MEM-03 — PreferencesService

## Contexto
Camada de acesso a `UserMemory` (long-term). Usa Prisma (não Knex/SQLite como o template) por consistência com o resto do projeto. Método principal `getUserContext(userId)` formata as preferências como string para injeção no system prompt do agente. Upsert por (userId, topic) garante que cada tópico tem sempre o valor mais recente.

## Critérios de aceite
- [ ] CA-01: `upsertMemory(userId, topic, value)` faz upsert via Prisma — cria ou atualiza
- [ ] CA-02: `getMemories(userId)` retorna array `{ topic, value }[]` ordenado por `updatedAt` desc
- [ ] CA-03: `getUserContext(userId)` retorna string formatada para injeção no prompt, ou `undefined` se sem memories
- [ ] CA-04: `getUserContext` formata como `"${topic}: ${value}"` separados por `\n`
- [ ] CA-05: Classe injetável via DI (construtor recebe instância Prisma)
- [ ] CA-06: Nenhum acesso direto ao Prisma fora do `PreferencesService` para operações de memória

## Contrato técnico

```typescript
// apps/api/src/services/preferences.service.ts

export class PreferencesService {
  constructor(private readonly db: PrismaClient) {}

  async upsertMemory(userId: string, topic: string, value: string): Promise<void>

  async getMemories(userId: string): Promise<Array<{ topic: string; value: string }>>

  async getUserContext(userId: string): Promise<string | undefined>
}
```

**Implementação de getUserContext:**
```typescript
async getUserContext(userId: string): Promise<string | undefined> {
  const memories = await this.getMemories(userId)
  if (memories.length === 0) return undefined
  return memories.map(m => `${m.topic}: ${m.value}`).join('\n')
}
```

**Upsert via Prisma:**
```typescript
await this.db.userMemory.upsert({
  where: { userId_topic: { userId, topic } },
  update: { value },
  create: { userId, topic, value },
})
```

## Fora do escopo
- Bulk upsert (múltiplos tópicos de uma vez)
- Listagem paginada para admin
- Validação de tópicos permitidos (enum de topics)
