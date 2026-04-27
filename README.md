# Orion — Agente de Inteligência de Vendas

**Orion** é um sistema agentico de análise de vendas corporativas que combina **LangGraph**, **Neo4j** e **LLMs** para responder perguntas em linguagem natural sobre performance comercial, DRE, fluxo de caixa, forecast e métricas SaaS.

> 🔗 **Demo:** http://localhost:3000  
> 📖 **Swagger UI:** http://localhost:3001/docs  
> 🔍 **LangSmith:** https://smith.langchain.com (projeto: `orion`)

---

## Stack

| Camada              | Tecnologia                                              | Função                                                              |
| ------------------- | ------------------------------------------------------- | ------------------------------------------------------------------- |
| **Frontend**        | Next.js 15 + React 19 + Recharts + Tailwind + shadcn/ui | Interface de chat com gráficos dinâmicos                            |
| **Backend**         | Fastify 5 + TypeScript                                  | API REST, orquestração do agente                                    |
| **Grafo**           | Neo4j 5                                                 | Dados de vendas, DRE, fluxo de caixa, forecast, churn, ARR, CAC/LTV |
| **Relacional**      | PostgreSQL + Prisma                                     | Histórico de conversas, preferências do usuário, autenticação       |
| **Agente**          | LangGraph + OpenRouter (DeepSeek V4 Flash)              | Pipeline agentico com 10 nós especializados                         |
| **Observabilidade** | LangSmith                                               | Tracing de execuções do grafo                                       |

---

## Arquitetura em 30 segundos

```
Usuário → Frontend (Next.js) → POST /api/query → Backend (Fastify)
                                                      ↓
                                              LangGraph Agent
                                                ├─ guardrails
                                                ├─ planner
                                                ├─ cypher → Neo4j
                                                ├─ executor
                                                ├─ synthesizer
                                                ├─ extractMemory
                                                ├─ savePreferences
                                                └─ summarize
                                                      ↓
                                              AgentResponse (prosa + gráfico)
                                                      ↓
Usuário ← Frontend ← Chart + Texto ← ← ← ← ← ← ← ← ←
```

O frontend **não sabe** que existe LangGraph, Neo4j ou LLM — recebe apenas um contrato `AgentResponse` tipado.

---

## Quick Start

### Pré-requisitos

- Node.js 20+
- Docker (PostgreSQL + Neo4j)
- Conta OpenRouter (ou chave de LLM compatível)

### 1. Subir os bancos

```bash
docker compose up -d
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.example .env
# Edite .env com sua OPENROUTER_API_KEY e LANGSMITH_API_KEY
```

### 3. Instalar dependências e rodar migrations

```bash
npm install
npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
```

### 4. Popular o grafo Neo4j

```bash
npx tsx -r dotenv/config apps/api/src/scripts/seed-neo4j.ts
```

### 5. Rodar

```bash
npm run dev
```

Acesse http://localhost:3000

---

## Estrutura do projeto

```
orion/
├── apps/
│   ├── api/             # Backend Fastify + Agente LangGraph
│   │   ├── src/
│   │   │   ├── agent/       # Grafo, nós, edge conditions
│   │   │   ├── prompts/     # Prompts v1 (guardrails, planner, cypher, synthesizer)
│   │   │   ├── routes/      # query, history, auth, health
│   │   │   ├── services/    # Neo4j, OpenRouter, memória, preferências
│   │   │   ├── middleware/  # Autenticação, autorização, error handler
│   │   │   └── scripts/     # seed-neo4j, testes do agente
│   │   └── prisma/          # Schema, migrations
│   └── web/             # Frontend Next.js
│       └── src/
│           ├── app/         # Páginas (chat, login, register)
│           ├── components/  # UI e domain components
│           ├── hooks/       # TanStack Query hooks
│           └── stores/      # Zustand stores
├── packages/
│   └── types/           # Tipos compartilhados (AgentResponse, ChartPayload)
├── docs/
│   ├── ARCHITECTURE.md        # Arquitetura frontend + backend
│   └── specs/                 # Especificações técnicas (AGT, AUTH, INF, MEM)
├── docker-compose.yml
└── turbo.json
```

---

## Testes

```bash
npm test                    # Todos os testes
npx vitest run              # Testes unitários (30)
npx vitest run apps/api/src/__tests__/neo4j-seed-query.test.ts  # Testes Neo4j (22)
```

**Total: 52 testes — 100% passando**

---

## Licença

MIT © Victor Fernandes
