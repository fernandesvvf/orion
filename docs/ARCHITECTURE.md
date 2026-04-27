# Orion — Arquitetura Frontend + Backend

> Este documento cobre a arquitetura do **frontend (Next.js)** e **backend (Fastify)**, incluindo camadas, rotas, bancos de dados e contratos.
> Para a arquitetura da camada de IA (agente, nós, prompts, memória), veja [ARCHITECTURE-AI.md](./ARCHITECTURE-AI.md).

---

## Princípio central

**Separação entre infraestrutura, orquestração e apresentação.** O agente de IA é um detalhe de implementação do backend — o frontend não sabe se existe LangGraph, Neo4j ou LLM. Ele só conhece o contrato `AgentResponse`. Cada camada pode evoluir independentemente.

---

## Visão geral do sistema

```
┌──────────────────────────────────────────────────────────────────┐
│                      FRONTEND (Next.js 15)                        │
│                                                                   │
│   Páginas: / (chat + dashboard), /login, /register                │
│   Componentes: ChatPanel, ChartPanel, HistorySidebar              │
│   Estado: Zustand (conversationId + mensagens)                    │
│   Dados: TanStack Query (mutations + queries)                     │
│   Gráficos: Recharts (DynamicChart wrapper)                       │
│                                                                   │
│   Chat → POST /api/query → AgentResponse { prose, chart, ... }   │
│   Painel lateral → GET /api/history → ConversationSummary[]      │
│   Login → POST /api/auth/login → { token }                       │
│   Registro → POST /api/auth/register → { token }                 │
└────────────────────────────────┬──────────────────────────────────┘
                                 │ HTTP (JSON)
┌────────────────────────────────▼──────────────────────────────────┐
│                      BACKEND (Fastify 5)                           │
│                                                                   │
│   ┌──────────────────────────────────────────────────────────┐    │
│   │                  ROUTE LAYER                               │    │
│   │   routes/query/     POST /api/query                        │    │
│   │   routes/history/   GET /api/history                       │    │
│   │   routes/auth/      POST /api/auth/login|register          │    │
│   │   routes/health/    GET /api/health                        │    │
│   │   • Valida input com Zod                                   │    │
│   │   • Chama Service correspondente                            │    │
│   │   • Serializa resposta                                      │    │
│   └──────────────────────────────────────────────────────────┘    │
│                               │                                   │
│   ┌───────────────────────────▼──────────────────────────────────┐│
│   │                  SERVICE LAYER                                ││
│   │   query.service.ts      → LangGraph Agent + Prisma (history)  ││
│   │   history.service.ts    → Prisma CRUD                         ││
│   │   auth.service.ts       → JWT + Prisma                        ││
│   │   preferences.service   → Prisma (user_memories)              ││
│   │   • Orquestra agente ou banco                                 ││
│   │   • Não conhece HTTP (sem req/reply)                          ││
│   │   • Lança erros de domínio                                    ││
│   └───────────────────────────────────────────────────────────────┘│
│                               │                                    │
│   ┌───────────────────────────▼──────────────────────────────────┐ │
│   │                    DATA LAYER                                 │ │
│   │                                                               │ │
│   │   ┌─────────────────┐        ┌────────────────────────────┐  │ │
│   │   │    Neo4j 5      │        │  PostgreSQL (Prisma ORM)    │  │ │
│   │   │  Grafo de      │        │                            │  │ │
│   │   │  vendas:       │        │  conversations              │  │ │
│   │   │  6 produtos    │        │  messages                   │  │ │
│   │   │  5 regiões     │        │  users                      │  │ │
│   │   │  10 equipes    │        │  user_memories              │  │ │
│   │   │  30 vendedores │        │  user_preferences_cache     │  │ │
│   │   │  2.760 vendas  │        └────────────────────────────┘  │ │
│   │   │  + DRE, FC,    │                                        │ │
│   │   │  forecast,     │                                        │ │
│   │   │  churn, ARR,   │                                        │ │
│   │   │  CAC/LTV       │                                        │ │
│   │   └─────────────────┘                                        │ │
│   └───────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Backend — Estrutura de pastas

```
apps/api/src/
├── server.ts                    # Bootstrap Fastify, plugins, routes, CORS
├── config.ts                    # Env vars validadas com Zod (ZodSchema)
│
├── routes/
│   ├── query/
│   │   ├── index.ts             # Barrel export
│   │   ├── query.route.ts       # POST /api/query
│   │   ├── query.schema.ts      # Zod schemas para request/response
│   │   └── query.service.ts     # Orquestra agente + salva histórico
│   ├── history/
│   │   ├── index.ts
│   │   ├── history.route.ts     # GET /api/history, GET /:id, DELETE /:id
│   │   └── history.service.ts   # CRUD de conversas
│   ├── auth/
│   │   ├── index.ts
│   │   ├── auth.route.ts        # POST /login, POST /register
│   │   └── auth.service.ts      # JWT + bcrypt + Prisma
│   └── health/
│       └── health.route.ts      # GET /api/health — status dos bancos
│
├── middleware/
│   ├── authenticate.ts          # JWT verification, injeta userId no request
│   ├── authorize.ts             # Role-based access control
│   └── error-handler.ts         # AppError → ApiError formatado
│
├── services/
│   ├── memory.service.ts         # PostgresSaver (checkpointer do LangGraph)
│   ├── preferences.service.ts    # CRUD user_memories (tópicos de interesse)
│   ├── neo4j.driver.ts           # Driver Neo4j singleton
│   ├── neo4j.service.ts          # Runner de queries Cypher
│   └── openrouter.service.ts     # Cliente LLM via OpenRouter
│
├── agent/
│   ├── factory.ts                # buildAgent() — instancia serviços, compila grafo
│   ├── graph.ts                  # AgentState, nós, edges, compile
│   └── nodes/
│       ├── guardrails.node.ts    # Classifica se pergunta é segura
│       ├── blocked.node.ts       # Retorna resposta de bloqueio
│       ├── planner.node.ts       # Decompõe pergunta complexa em sub-perguntas
│       ├── cypher.node.ts        # Gera query Cypher via LLM
│       ├── executor.node.ts      # Executa Cypher no Neo4j
│       ├── corrector.node.ts     # Corrige query que falhou (até N retries)
│       ├── synthesizer.node.ts   # Monta AgentResponse (prosa + gráfico)
│       ├── extract-memory.node.ts# Extrai preferências do usuário via LLM
│       ├── save-preferences.node.ts # Persiste preferências no PostgreSQL
│       └── summarization.node.ts # Resume conversas longas
│
├── prompts/
│   └── v1/
│       ├── guardrails.prompt.ts
│       ├── planner.prompt.ts
│       ├── cypher.prompt.ts
│       ├── corrector.prompt.ts
│       ├── synthesizer.prompt.ts
│       ├── extract-memory.prompt.ts
│       └── summarization.prompt.ts
│
├── utils/
│   ├── errors.ts                 # AppError, NotFoundError, ValidationError
│   ├── jwt.ts                    # sign/verify JWT
│   ├── logger.ts                 # Pino logger
│   └── prisma.ts                 # PrismaClient singleton
│
├── types/
│   └── fastify.d.ts              # Extensão de tipo do Fastify (userId)
│
└── scripts/
    ├── seed-neo4j.ts             # Popula grafo com 4.041 nós realistas
    ├── test-agent.ts             # Teste manual do agente completo
    ├── test-batch.ts             # Teste batch com múltiplas perguntas
    ├── test-llm.ts               # Teste de conexão OpenRouter
    ├── test-neo4j.ts             # Teste de conexão Neo4j
    ├── test-models.ts            # Lista modelos disponíveis
    └── list-free-models.ts       # Lista modelos free do OpenRouter
```

---

## Frontend — Estrutura de pastas

```
apps/web/src/
├── app/
│   ├── layout.tsx                # Root layout — Providers globais (Auth, QueryClient)
│   ├── page.tsx                  # Home — ChatPanel + ChartPanel lado a lado
│   ├── globals.css               # Estilos globais, variáveis CSS
│   ├── providers.tsx             # Providers aninhados
│   └── (auth)/
│       ├── layout.tsx            # Layout de autenticação (redirect se logado)
│       ├── login/page.tsx        # Página de login
│       └── register/page.tsx     # Página de registro
│
├── components/
│   └── domain/
│       ├── chat/
│       │   └── chat-panel.tsx    # Input + lista de mensagens + follow-ups
│       ├── dashboard/
│       │   ├── chart-panel.tsx   # Renderiza ChatPayload via DynamicChart
│       │   └── dynamic-chart.tsx # Wrapper Recharts (bar, line, pie, area, scatter)
│       └── history/
│           └── history-sidebar.tsx # Lista conversas anteriores
│
├── hooks/
│   ├── use-ask-agent.ts          # Mutation POST /api/query
│   ├── use-history.ts            # Query GET /api/history
│   ├── use-load-conversation.ts  # Query GET /api/history/:id
│   ├── use-delete-conversation.ts# Mutation DELETE /api/history/:id
│   └── useAuth.ts                # Auth context + helpers
│
├── stores/
│   ├── auth.store.ts             # Zustand — token, login, logout
│   └── conversation.store.ts     # Zustand — conversationId, mensagens, loading
│
└── lib/
    ├── api.ts                    # Axios instance with interceptors (JWT, refresh)
    └── utils.ts                  # formatCurrency, formatDate, etc.
```

---

## Contrato da API

### POST /api/query

```typescript
// Request
interface AskRequest {
  question: string;
  conversationId?: string;
}

// Response — AgentResponse
interface AgentResponse {
  prose: string; // Resposta analítica em linguagem natural
  chart: ChartPayload | null; // Gráfico opcional
  blocked: boolean; // Se foi bloqueado pelos guardrails
  blockReason?: string; // Motivo do bloqueio
  followUpQuestions: string[]; // 3 perguntas de acompanhamento
  conversationId: string; // Para continuar a conversa
}

interface ChartPayload {
  type: "bar" | "line" | "pie" | "area" | "scatter" | "none";
  title: string;
  data: Record<string, unknown>[];
  xKey: string;
  yKeys: string[];
}
```

### GET /api/history

```typescript
// Response
interface ConversationSummary {
  id: string;
  firstQuestion: string;
  messageCount: number;
  createdAt: string;
}
```

### POST /api/auth/login | /register

```typescript
interface AuthRequest {
  email: string;
  password: string;
  name?: string; // Apenas no register
}

interface AuthResponse {
  token: string;
  user: { id: string; email: string; name: string; role: string };
}
```

---

## Banco de Dados — PostgreSQL (Prisma)

```prisma
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  password  String
  name      String
  role      String   @default("viewer") // "viewer" | "admin"
  createdAt DateTime @default(now())
  conversations Conversation[]
  memories    UserMemory[]
}

model Conversation {
  id           String    @id @default(uuid())
  userId       String
  user         User      @relation(fields: [userId], references: [id])
  createdAt    DateTime  @default(now())
  summary      String?   // MEM-08: resumo automático de conversas longas
  messages     Message[]
}

model Message {
  id             String       @id @default(uuid())
  conversationId String
  conversation   Conversation @relation(fields: [conversationId], references: [id])
  role           String       // "user" | "assistant"
  content        String       // Pergunta ou AgentResponse serializado
  createdAt      DateTime     @default(now())
}

model UserMemory {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  topic     String   // Ex: "região_interesse", "segmento_preferido"
  value     String   // Ex: "Sudeste", "Enterprise"
  updatedAt DateTime @default(now()) @updatedAt
  @@unique([userId, topic])
}
```

---

## Banco de Dados — Neo4j (Grafo de Vendas)

```
Nós (14 tipos, 4.041 total):

  (:Region          { id, name })
  (:Manager         { id, name, role, seniority, salary })
  (:Team            { id, name, focusSegment })
  (:Seller          { id, name, seniority, role, salary, quota })
  (:Product         { id, name, basePrice, cogsRate })
  (:Sale            { id, value, date, channel, segment, product, margin, status, ... })
  (:Pipeline        { id, value, stage, probability, product, segment })
  (:Goal            { id, target, period })
  (:DreRecord       { id, period, revenue, cogs, grossProfit, grossMargin, operatingExpenses, ebitda, ebitdaMargin })
  (:CashFlow        { id, period, operatingInflow, operatingOutflow, accumulatedCash })
  (:Forecast        { id, period, projectedRevenue, projectedEbitda, confidence })
  (:ChurnRecord     { id, period, segment, churnRate, mrrLost })
  (:ArrRecord       { id, period, arr, nrr })
  (:CACRecord       { id, period, cac, ltv, ltvCacRatio })

Relacionamentos (11):

  (:Region)-[:HAS_TEAM]->(:Team)-[:HAS_SELLER]->(:Seller)-[:MADE]->(:Sale)
  (:Manager)-[:MANAGES]->(:Team)
  (:Team)-[:HAS_GOAL]->(:Goal)
  (:Team)-[:HAS_DRE]->(:DreRecord)
  (:Team)-[:HAS_FORECAST]->(:Forecast)
  (:Team)-[:HAS_ARR]->(:ArrRecord)
  (:Team)-[:HAS_CAC]->(:CACRecord)
  (:Seller)-[:HAS_PIPELINE]->(:Pipeline)
```

---

## Fluxo de uma pergunta

```
1. Usuário digita "Qual região teve maior receita no Q1?"
2. Frontend → POST /api/query { question }
3. query.service.ts:
   a. Guarda mensagem do usuário no PostgreSQL
   b. Busca userContext (preferências do usuário)
   c. Invoca o agente LangGraph
   d. Salva resposta do agente no PostgreSQL
   e. Retorna AgentResponse
4. Frontend renderiza prosa + gráfico + follow-ups
```

---

## Fronteiras que nunca podem ser cruzadas

```
❌ Route acessa Neo4j ou LangGraph diretamente
❌ Agent acessa Prisma (histórico é do Service)
❌ Frontend conhece Cypher, Neo4j ou estrutura interna do grafo
❌ UI Component faz chamada de API ou usa hook de dados
❌ Hook retorna JSX
❌ LLM output chega ao cliente sem validação Zod
❌ Cypher gerado interpola string do usuário diretamente
```

---

## Decisões de design

### Dois bancos de dados

Neo4j para traversal de grafos (vendas). PostgreSQL para CRUD estruturado (histórico, auth, memória). Usar um banco só para ambos criaria impedância desnecessária.

### JWT para autenticação

Token stateless no header `Authorization: Bearer <token>`. O middleware `authenticate` decodifica e injeta `userId` no request. Roles (`viewer`, `admin`) controlam acesso a funcionalidades.

### Zustand + TanStack Query

Zustand para estado local síncrono (conversationId, mensagens na tela). TanStack Query para cache e sincronização com o servidor (histórico, mutations).

### DynamicChart wrapper

Um único componente recebe `ChartPayload` e renderiza o gráfico correto. Adicionar novo tipo = adicionar um `case` no Recharts switch.

---

_Orion · Victor Fernandes · 2026_
