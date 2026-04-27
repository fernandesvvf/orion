# Skill: devops

> Use quando: deploy, CI/CD, infraestrutura local e produção do Orion.

---

## Pré-condições

- Build limpo: `turbo build` — zero erros
- `turbo typecheck && turbo lint` — zero erros
- `.env.example` atualizado com variáveis novas
- Docker Compose subindo sem erros: `docker compose ps`

---

## Infraestrutura local (Docker Compose)

```bash
# Subir PostgreSQL + Neo4j
docker compose up -d

# Verificar saúde
docker compose ps
curl http://localhost:3001/health

# Neo4j Browser (visualizar grafo)
# http://localhost:7474 — user: neo4j / pass: orion_neo4j

# Parar
docker compose down
```

---

## Setup inicial do projeto

```bash
# 1. Instalar dependências
npm install

# 2. Subir infraestrutura
docker compose up -d

# 3. Gerar Prisma Client + migration
cd apps/api && npx prisma migrate dev --name init

# 4. Seed PostgreSQL
npx prisma db seed

# 5. Seed Neo4j
npx tsx src/scripts/seed-neo4j.ts

# 6. Rodar em dev
cd ../.. && turbo dev
```

---

## Migrations — dev vs test

```bash
# Nova migration
cd apps/api && npx prisma migrate dev --name nome_da_migration

# Aplicar no banco de testes (obrigatório após toda migration)
DATABASE_URL=postgresql://orion:orion@localhost:5432/orion_test npx prisma migrate deploy
```

**Sintoma de esquecimento:** erros de coluna/tabela inexistente APENAS nos testes.

---

## Comandos Turborepo

```bash
turbo dev               # api (porta 3001) + web (porta 3000) em paralelo
turbo build             # build de todos os apps
turbo typecheck         # TypeScript em todos os apps
turbo lint              # ESLint em todos os apps
turbo test              # Vitest em todos os apps
turbo clean             # limpa dist/ e .next/
```

---

## Infraestrutura de produção (sugerida)

| Camada | Plataforma |
|---|---|
| Frontend | Vercel |
| Backend API | Railway |
| PostgreSQL | Railway managed |
| Neo4j | Neo4j Aura (free tier para demo) |
| Observabilidade | LangSmith |

### Deploy backend (Railway)

1. Criar projeto Railway → adicionar serviço Node.js
2. Root Directory: `/` (raiz do monorepo)
3. Start command:
   ```
   cd apps/api && npx prisma generate && npx prisma migrate deploy && node dist/server.js
   ```
4. Configurar variáveis de ambiente (todas do `.env.example`)

### Deploy frontend (Vercel)

1. Importar repositório → Root Directory: `apps/web`
2. Variáveis de ambiente:
   ```
   NEXT_PUBLIC_API_URL=https://sua-api.railway.app
   ```

---

## Health check

O endpoint `GET /health` deve retornar:

```json
{
  "status": "ok",
  "postgres": true,
  "neo4j": true
}
```

Se qualquer banco estiver indisponível → `"status": "degraded"`.

---

## Troubleshooting

| Sintoma | Causa provável | Ação |
|---|---|---|
| Neo4j não conecta | Container não subiu ainda | `docker compose ps` → aguardar healthcheck |
| `@orion/types` não encontrado no build | Railway buildando só `apps/api` | Root Directory deve ser `/` |
| LLM timeout | Resposta do OpenRouter lenta | Aumentar `CYPHER_MAX_RETRIES` ou trocar modelo |
| Cypher inválido em loop | Schema do grafo desatualizado no prompt | Atualizar `prompts/v1/cypher.prompt.ts` |
| Prisma Client desatualizado | Migration sem `prisma generate` | `npx prisma generate` |

---

## Regras

- **Nunca** deploy sem `turbo typecheck && turbo lint` passando
- **Sempre** `prisma migrate deploy` antes de start em produção
- **Sempre** verificar `/health` após deploy
- **Nunca** commitar `.env` — apenas `.env.example`
