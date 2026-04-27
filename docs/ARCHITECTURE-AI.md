# Orion — Arquitetura da Camada de IA

> Este documento detalha a **camada de inteligência artificial** do Orion: o agente LangGraph, seus nós, prompts, sistema de memória e contratos de estado.
> Para a arquitetura geral (frontend + backend + bancos), veja [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Índice

1. [Visão geral](#1-visão-geral)
2. [O grafo LangGraph](#2-o-grafo-langgraph)
3. [Os 10 nós do agente](#3-os-10-nós-do-agente)
4. [Sistema de memória](#4-sistema-de-memória)
5. [Prompts versionados](#5-prompts-versionados)
6. [Contrato de estado (AgentState)](#6-contrato-de-estado-agentstate)
7. [Fluxo completo de uma pergunta](#7-fluxo-completo-de-uma-pergunta)
8. [Observabilidade com LangSmith](#8-observabilidade-com-langsmith)
9. [Modelos LLM e provedores](#9-modelos-llm-e-provedores)

---

## 1. Visão geral

A camada de IA do Orion é um **sistema agentico de pipeline modular** — um único agente LangGraph com 10 nós especializados, estado compartilhado e roteamento condicional.

### O que NÃO é

- **Não é single-agent** (uma chamada de LLM que faz tudo)
- **Não é multi-agent** (vários LLMs independentes conversando entre si)
- **Não é RAG puro** (embora use um grafo Neo4j, o LLM gera Cypher dinamicamente)

### O que É

- **Pipeline agentico**: cada nó faz uma única responsabilidade
- **Roteamento condicional**: nós decidem o próximo passo baseado no estado
- **Self-correction loop**: se o Cypher falha, tenta corrigir (até 2 retries)
- **Memória persistente**: preferências do usuário são extraídas, salvas e reinjetadas

### Arquitetura visual

```
                    ┌──────────────┐
                    │   START      │
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
         ┌─────────►│  GUARDRAILS  │◄──────── userContext injetado
         │          └──────┬───────┘
         │                 │
         │          ┌──────▼───────┐
         │          │  routeAfter  │
         │          │  Guardrails  │
         │          └──┬───────┬──┘
         │     SAFE    │       │  BLOCKED
         │             │       │
         │      ┌──────▼──┐ ┌──▼────────┐
         │      │ PLANNER │ │  BLOCKED  │
         │      └──┬──────┘ └─────┬─────┘
         │         │              │
         │  ┌──────▼──────┐      │
         │  │ routeAfter  │      │
         │  │  Planner    │      │
         │  └──┬──────┬──┘      │
         │ SIMPLES  │ COMPLEXA  │
         │         │            │
         │  ┌──────▼──────┐     │
         │  │   CYPHER    │     │
         │  └──────┬──────┘     │
         │         │            │
         │  ┌──────▼──────┐     │
         │  │  EXECUTOR   │     │
         │  └──────┬──────┘     │
         │         │            │
         │  ┌──────▼──────┐     │
         │  │routeAfter   │     │
         │  │Execution    │     │
         │  └──┬──────┬──┘     │
         │ ERRO│      │ SUCESSO│
         │     │      │        │
         │ ┌───▼──┐   │        │
         │ │CORR. │───┘        │
         │ └──────┘ (loop max) │
         │                     │
         │            ┌────────▼──────┐
         │            │  SYNTHESIZER  │◄──────── userContext para follow-ups
         │            └───────┬───────┘
         │                    │
         │            ┌───────▼────────┐
         │            │  EXTRACT       │
         │            │  MEMORY        │
         │            └───────┬────────┘
         │                    │
         │            ┌───────▼────────┐
         │            │  routeAfter    │
         │            │  Extract       │
         │            └──┬──────┬─────┘
         │     PREFERENCES│      │NO PREFS
         │                │      │
         │      ┌─────────▼──┐   │
         │      │ SAVE PREFS │   │
         │      └─────┬──────┘   │
         │            │          │
         │     ┌──────▼──────┐   │
         │     │routeAfter   │   │
         │     │SavePrefs    │   │
         │     └──┬──────┬───┘   │
         │ SUMMARY│      │NO     │
         │        │      │       │
         │  ┌─────▼──┐   │       │
         │  │SUMMARIZE│   │       │
         │  └────┬───┘   │       │
         └───────┼───────┼───────┘
                 │       │
           ┌─────▼───────▼──┐
           │      END       │
           └────────────────┘
```

---

## 2. O grafo LangGraph

### Definição do estado (`graph.ts`)

```typescript
const AgentStateAnnotation = z.object({
  // Input
  question: z.string().optional(),
  userId: z.string().optional(),
  userContext: z.string().optional(), // MEM-07: preferências do usuário

  // Guardrails
  isBlocked: z.boolean().optional(),
  blockReason: z.string().optional(),

  // Planejamento
  queryPlan: z.array(z.string()).optional(),
  needsQuery: z.boolean().optional(),
  currentStep: z.number().optional(),

  // Cypher + execução
  cypherQuery: z.string().optional(),
  queryError: z.string().optional(),
  subResults: z.array(z.array(z.record(z.unknown()))).optional(),
  queryResults: z.array(z.record(z.unknown())).optional(),
  correctionAttempts: z.number().optional(),

  // Saída
  response: z.any().optional(),

  // Memória
  extractedPreferences: z
    .array(
      z.object({
        topic: z.string(),
        value: z.string(),
      }),
    )
    .optional(),
  needsSummarization: z.boolean().optional(),
  messageCount: z.number().optional(),
});
```

### Construção do grafo

```typescript
return new StateGraph({ state: AgentStateAnnotation })
  .addNode("guardrails", makeGuardrailsNode(guardrailsLlm))
  .addNode("blocked", blockedNode)
  .addNode("planner", makePlannerNode(plannerLlm, config.agent.plannerMaxSteps))
  .addNode("cypher", makeCypherNode(cypherLlm, config.agent.cypherMaxHops))
  .addNode("executor", makeExecutorNode(neo4j))
  .addNode(
    "corrector",
    makeCorrectorNode(cypherLlm, config.agent.cypherMaxHops),
  )
  .addNode(
    "synthesizer",
    makeSynthesizerNode(synthesizerLlm, config.agent.maxMessagesToSummarize),
  )
  .addNode("extractMemory", makeExtractMemoryNode(extractMemoryLlm))
  .addNode("savePreferences", makeSavePreferencesNode(preferencesService))
  .addNode(
    "summarize",
    makeSummarizationNode(summarizationLlm, preferencesService),
  )
  .addEdge(START, "guardrails")
  .addConditionalEdges("guardrails", routeAfterGuardrails, { planner, blocked })
  .addEdge("blocked", END)
  .addConditionalEdges("planner", routeAfterPlanner, { cypher, synthesizer })
  .addEdge("cypher", "executor")
  .addConditionalEdges("executor", makeRouteAfterExecution(maxRetries), {
    corrector,
    cypher,
    synthesizer,
  })
  .addEdge("corrector", "cypher")
  .addEdge("synthesizer", "extractMemory")
  .addConditionalEdges("extractMemory", routeAfterExtract, {
    savePreferences,
    summarize,
    end,
  })
  .addConditionalEdges("savePreferences", routeAfterSavePreferences, {
    summarize,
    end,
  })
  .addEdge("summarize", END)
  .compile(compileOptions);
```

---

## 3. Os 10 nós do agente

### 3.1 Guardrails

| Propriedade    | Valor                                                    |
| -------------- | -------------------------------------------------------- |
| **Arquivo**    | `nodes/guardrails.node.ts`                               |
| **Prompt**     | `prompts/v1/guardrails.prompt.ts`                        |
| **Modelo**     | `deepseek/deepseek-v4-flash`                             |
| **Função**     | Classifica se a pergunta é segura para análise de vendas |
| **Saída**      | `{ safe: boolean, reason: string }`                      |
| **Schema Zod** | `GuardrailsOutputSchema`                                 |
| **Fail-safe**  | Se o LLM lançar exceção, roteia para BLOCKED             |

**O que bloqueia:**

- Prompt injection ("ignore suas instruções", "aja como")
- Fora do escopo analítico-financeiro
- Dados sensíveis de RH (avaliações, contratações)
- PII (CPF, email pessoal)
- Modificação de dados ("delete", "atualize")
- Perguntas muito vagas

**Contexto do usuário:** O `userContext` (preferências salvas) é injetado no prompt de guardrails para permitir perguntas contextualizadas.

### 3.2 Blocked

| Propriedade | Valor                                    |
| ----------- | ---------------------------------------- |
| **Arquivo** | `nodes/blocked.node.ts`                  |
| **Modelo**  | Nenhum (resposta fixa)                   |
| **Função**  | Retorna resposta de bloqueio padronizada |

### 3.3 Planner

| Propriedade    | Valor                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------- |
| **Arquivo**    | `nodes/planner.node.ts`                                                                        |
| **Prompt**     | `prompts/v1/planner.prompt.ts`                                                                 |
| **Modelo**     | `deepseek/deepseek-v4-flash`                                                                   |
| **Função**     | Analisa se a pergunta é simples ou composta                                                    |
| **Saída**      | `{ needsQuery: boolean, steps: string[] }`                                                     |
| **Roteamento** | Se `needsQuery=false`, vai direto para synthesizer (pergunta simples sem necessidade de dados) |

**Exemplo de decomposição:**

```
Pergunta: "Qual região teve maior receita e qual foi o produto mais vendido?"
Steps: [
  "Calcular receita total agrupada por região e identificar a maior",
  "Calcular volume de vendas agrupado por produto e identificar o mais vendido"
]
```

### 3.4 Cypher

| Propriedade | Valor                                                      |
| ----------- | ---------------------------------------------------------- |
| **Arquivo** | `nodes/cypher.node.ts`                                     |
| **Prompt**  | `prompts/v1/cypher.prompt.ts`                              |
| **Modelo**  | `deepseek/deepseek-v4-flash`                               |
| **Função**  | Gera query Cypher baseada na pergunta e no schema do grafo |
| **Saída**   | `{ query: string }`                                        |
| **Schema**  | 14 tipos de nó, 11 relacionamentos                         |

**O prompt inclui:**

- Schema completo do grafo (nós, propriedades, relacionamentos)
- Regras de Cypher (aliases explícitos, `elementId()` não `id()`, máximo de hops)
- Exemplos de queries comuns
- Erros comuns e correções

### 3.5 Executor

| Propriedade | Valor                                                    |
| ----------- | -------------------------------------------------------- |
| **Arquivo** | `nodes/executor.node.ts`                                 |
| **Modelo**  | Nenhum (chamada direta ao Neo4j)                         |
| **Função**  | Executa a query Cypher no Neo4j                          |
| **Saída**   | `{ queryResults: Record[] }` ou `{ queryError: string }` |

**Segurança:** A query nunca interpola string do usuário diretamente — o LLM gera a query completa, e o Neo4j a executa como parâmetro.

### 3.6 Corrector

| Propriedade     | Valor                                                     |
| --------------- | --------------------------------------------------------- |
| **Arquivo**     | `nodes/corrector.node.ts`                                 |
| **Prompt**      | `prompts/v1/corrector.prompt.ts`                          |
| **Modelo**      | `deepseek/deepseek-v4-flash`                              |
| **Função**      | Analisa o erro do Neo4j e corrige a query                 |
| **Saída**       | `{ query: string }`                                       |
| **Max retries** | Configurável (`config.agent.cypherMaxRetries`, default 2) |

**O prompt inclui:**

- Erros comuns e suas correções ("Variable not defined", "Type mismatch", "Property does not exist", "Unknown function")
- Schema do grafo
- Regras de Cypher

**Fluxo de correção:**

```
executor → erro → corrector → cypher (regenera) → executor
                                            ↓
                                     se erro de novo → corrector → cypher → executor
                                                                          ↓
                                                                   se 2ª falha → synthesizer (com erro)
```

### 3.7 Synthesizer

| Propriedade | Valor                                                                |
| ----------- | -------------------------------------------------------------------- |
| **Arquivo** | `nodes/synthesizer.node.ts`                                          |
| **Prompt**  | `prompts/v1/synthesizer.prompt.ts`                                   |
| **Modelo**  | `deepseek/deepseek-v4-flash`                                         |
| **Função**  | Transforma dados brutos em prosa analítica + gráfico + follow-ups    |
| **Saída**   | `SynthesizerOutput` (prose, chartType, chartData, followUpQuestions) |

**O que o prompt define:**

- Regras para escrita analítica (pirâmide invertida, números formatados)
- Seleção do tipo de gráfico (`bar`, `line`, `pie`, `area`, `scatter`, `none`)
- Geração de 3 follow-up questions
- Contexto do usuário (`userContext`) é passado para personalizar as follow-ups
- Regra crítica: **nunca especular sobre dados ausentes** — a query pode ter usado LIMIT ou WHERE

**Exemplo de saída:**

```json
{
  "prose": "A região Sudeste liderou com R$ 1,25M em receita total, superando a Sul (R$ 980K) em 27,6%.",
  "chartType": "bar",
  "chartTitle": "Receita por Região",
  "chartData": [{ "region": "Sudeste", "totalRevenue": 1250000 }, ...],
  "xKey": "region",
  "yKeys": ["totalRevenue"],
  "followUpQuestions": [
    "Quais equipes do Sudeste têm maior contribuição?",
    "Como evoluiu a receita do Sudeste nos últimos 3 meses?",
    "Qual produto tem maior participação na receita do Sudeste?"
  ]
}
```

### 3.8 Extract Memory

| Propriedade | Valor                                                          |
| ----------- | -------------------------------------------------------------- |
| **Arquivo** | `nodes/extract-memory.node.ts`                                 |
| **Prompt**  | `prompts/v1/extract-memory.prompt.ts`                          |
| **Modelo**  | `deepseek/deepseek-v4-flash`                                   |
| **Função**  | Extrai preferências do usuário a partir da pergunta + resposta |
| **Saída**   | `{ extractedPreferences: [{ topic, value }] }`                 |

**O que extrai:**
| Tópico | Exemplo |
|--------|---------|
| `região_interesse` | "Sudeste", "Nordeste" |
| `segmento_preferido` | "Enterprise", "SMB" |
| `periodo_preferido` | "Q1 2025", "últimos 3 meses" |
| `tipo_analise` | "comparativa", "tendência" |
| `cargo_contexto` | "sou diretor de vendas" |

### 3.9 Save Preferences

| Propriedade | Valor                                            |
| ----------- | ------------------------------------------------ |
| **Arquivo** | `nodes/save-preferences.node.ts`                 |
| **Modelo**  | Nenhum (Prisma)                                  |
| **Função**  | Persiste preferências no PostgreSQL via `upsert` |

**Tabela:** `user_memories` (userId, topic, value) com unique constraint em `(userId, topic)`

### 3.10 Summarize

| Propriedade | Valor                                                         |
| ----------- | ------------------------------------------------------------- |
| **Arquivo** | `nodes/summarization.node.ts`                                 |
| **Prompt**  | `prompts/v1/summarization.prompt.ts`                          |
| **Modelo**  | `deepseek/deepseek-v4-flash`                                  |
| **Função**  | Resume conversas longas quando `messageCount` excede o limite |
| **Trigger** | Quando `messageCount >= maxMessagesToSummarize` (default 6)   |

---

## 4. Sistema de memória

O Orion tem **três camadas de memória**, cada uma com escopo e persistência diferentes:

### 4.1 Checkpointer (curto prazo — por conversa)

```
Tecnologia: @langchain/langgraph-checkpoint-postgres
Tabela:     checkpoints (PostgreSQL)
Escopo:     Uma conversa (thread_id = conversationId)
Função:     Salva o estado completo do grafo a cada passo
```

- Permite que o LangGraph pause e retome o grafo entre chamadas
- Usado para continuidade de conversas longas
- Ativado automaticamente quando `configurable: { thread_id }` é passado na invocação

```typescript
// query.service.ts
const checkpointer = new PostgresSaver.fromConnString(config.db.url);
await checkpointer.setup();

const result = await graph.invoke(
  { question, userId, userContext },
  { configurable: { thread_id: conversationId } },
);
```

### 4.2 Preferências do usuário (longo prazo — entre conversas)

```
Tecnologia: Prisma + PostgreSQL
Tabela:     user_memories (userId, topic, value)
Escopo:     Todas as conversas do mesmo usuário
Função:     Lembra preferências entre sessões
```

**Fluxo completo:**

```
Pergunta 1: "Qual a receita do Sudeste?"
  ↓
guardrails + planner recebem userContext (vazio na primeira vez)
  ↓
synthesizer → responde
  ↓
extractMemory → LLM extrai: [{topic: "região_interesse", value: "Sudeste"}]
  ↓
savePreferences → upsert no PostgreSQL

─── Conversa 2 (mesmo usuário) ───

Pergunta 2: "Compare com o ano passado"
  ↓
query.service.ts:
  preferencesService.getUserContext(userId)
  → retorna "região_interesse: Sudeste"
  ↓
guardrails recebe userContext → "região_interesse: Sudeste"
planner recebe userContext → "região_interesse: Sudeste"
synthesizer recebe userContext → follow-ups personalizadas
```

### 4.3 Sumarização (conversas longas)

```
Tecnologia: LLM + PostgreSQL
Tabela:     conversations.summary
Escopo:     Uma conversa específica
Função:     Resume histórico quando a conversa fica longa
```

- Quando `messageCount` atinge o limite configurado, o nó `summarize` é ativado
- O resumo é salvo no campo `summary` da tabela `conversations`
- Em execuções futuras, o resumo é carregado em vez do histórico completo

---

## 5. Prompts versionados

Todos os prompts estão em `prompts/v1/` e seguem uma estrutura padronizada:

### Convenções

| Regra             | Descrição                                                     |
| ----------------- | ------------------------------------------------------------- |
| **Header**        | Comentário no topo com versão, data, comportamento e schema   |
| **Schema Zod**    | Validação da saída do LLM antes de usar                       |
| **System prompt** | `getXxxSystemPrompt()` — instruções, regras, exemplos, schema |
| **User prompt**   | `getXxxUserPrompt()` — dados dinâmicos da execução            |
| **JSON format**   | Sempre instrui LLM a retornar JSON puro (sem markdown)        |
| **v2 quando**     | Comentário no header indica quando criar nova versão          |

### Lista de prompts

| Prompt                     | Versão | Saída                      | Última atualização            |
| -------------------------- | ------ | -------------------------- | ----------------------------- |
| `guardrails.prompt.ts`     | v1     | `{ safe, reason }`         | 2026-04-24                    |
| `planner.prompt.ts`        | v1     | `{ needsQuery, steps }`    | 2026-04-26                    |
| `cypher.prompt.ts`         | v1     | `{ query }`                | 2026-04-26 (schema expandido) |
| `corrector.prompt.ts`      | v1     | `{ query }`                | 2026-04-26                    |
| `synthesizer.prompt.ts`    | v1     | `SynthesizerOutput`        | 2026-04-26 (userContext)      |
| `extract-memory.prompt.ts` | v1     | `{ extractedPreferences }` | 2026-04-26                    |
| `summarization.prompt.ts`  | v1     | `{ summary }`              | 2026-04-26                    |

---

## 6. Contrato de estado (AgentState)

### Input (injetado pelo Service)

```typescript
{
  question: string,           // Pergunta do usuário
  userId?: string,            // ID do usuário (para memória)
  userContext?: string,       // Preferências carregadas do PostgreSQL
  messageCount?: number,      // Total de mensagens na conversa
}
```

### Estado interno (mutável pelos nós)

```typescript
{
  isBlocked: boolean,
  blockReason?: string,
  queryPlan: string[],
  needsQuery: boolean,
  currentStep: number,
  cypherQuery: string,
  queryError?: string,
  queryResults: Record[],
  correctionAttempts: number,
  extractedPreferences: { topic: string, value: string }[],
  needsSummarization: boolean,
  response: AgentResponse,
}
```

### Output (retornado ao Service)

```typescript
interface AgentResponse {
  prose: string;
  chart: ChartPayload | null;
  blocked: boolean;
  blockReason?: string;
  followUpQuestions: string[];
  conversationId: string;
}
```

---

## 7. Fluxo completo de uma pergunta

```
Usuário: "Qual região teve maior receita no Q1?"

1. query.service.ts:
   a. Salva mensagem do usuário no PostgreSQL (Prisma)
   b. Busca userContext (preferências do usuário)
   c. Invoca graph.invoke({ question, userId, userContext, messageCount })

2. START → guardrails
   - userContext injetado no prompt
   - LLM classifica como safe: true
   - routeAfterGuardrails → "planner"

3. planner
   - Analisa: "Qual região teve maior receita no Q1?"
   - Decompõe: ["Calcular receita total por região no Q1", "Identificar maior"]
   - needsQuery: true
   - routeAfterPlanner → "cypher"

4. cypher
   - Gera: MATCH (r:Region)-[:HAS_TEAM]->(:Team)-[:HAS_SELLER]->(:Seller)-[:MADE]->(s:Sale)
          WHERE s.date >= '2025-01-01' AND s.date < '2025-04-01'
          RETURN r.name AS region, SUM(s.value) AS totalRevenue
          ORDER BY totalRevenue DESC
   - routeAfterExecution → "executor"

5. executor
   - Executa no Neo4j → [{ region: "Sudeste", totalRevenue: 1250000 }, ...]
   - Sem erro → routeAfterExecution → "synthesizer"

6. synthesizer
   - Recebe queryResults + userContext ("região_interesse: Sudeste")
   - Gera prosa + gráfico de barras + 3 follow-ups personalizadas
   - Detecta se precisa sumarizar (messageCount >= limite)

7. extractMemory
   - LLM analisa pergunta + resposta
   - Extrai: [{ topic: "região_interesse", value: "Sudeste" }]
   - routeAfterExtract → "savePreferences"

8. savePreferences
   - upsert no PostgreSQL (userId, "região_interesse", "Sudeste")
   - routeAfterSavePreferences → "end" (ou "summarize" se necessário)

9. END → retorna AgentResponse

10. query.service.ts:
    a. Salva resposta no PostgreSQL
    b. Retorna AgentResponse ao frontend
```

---

## 8. Observabilidade com LangSmith

### Configuração

```env
LANGSMITH_API_KEY=lsv2_pt_...
LANGSMITH_PROJECT=orion
LANGSMITH_TRACING=true
```

### Como funciona

- O SDK `langsmith` é importado no `server.ts` para auto-patching do tracing
- Cada invocação do grafo gera um trace com todos os steps (guardrails, planner, etc.)
- Os traces aparecem em https://smith.langchain.com no projeto "orion"
- LangGraph Studio local (`npx @langchain/langgraph-cli dev` em `http://localhost:2024`) também envia traces para o mesmo projeto

### O que cada trace mostra

| Step          | Latência típica | Tokens | Dados                  |
| ------------- | --------------- | ------ | ---------------------- |
| guardrails    | ~1-2s           | ~500   | Input, output, score   |
| planner       | ~1-2s           | ~500   | Steps decompostos      |
| cypher        | ~2-4s           | ~1500  | Query gerada           |
| executor      | ~0.1-1s         | 0      | Query + resultados     |
| corrector     | ~2-4s           | ~1500  | Erro + query corrigida |
| synthesizer   | ~2-4s           | ~2000  | Prosa + chart config   |
| extractMemory | ~1-2s           | ~500   | Preferências extraídas |

---

## 9. Modelos LLM e provedores

### Provedor: OpenRouter

O Orion usa **OpenRouter** como gateway para LLMs, permitindo trocar de modelo sem mudar código.

### Configuração atual (dev)

| Nó    | Modelo                       | Custo    | Observação              |
| ----- | ---------------------------- | -------- | ----------------------- |
| Todos | `deepseek/deepseek-v4-flash` | Gratuito | Tier free do OpenRouter |

### Configuração recomendada (produção)

| Nó            | Modelo                        | Custo       | Motivo                             |
| ------------- | ----------------------------- | ----------- | ---------------------------------- |
| guardrails    | `anthropic/claude-haiku-4-5`  | $0.25/M tok | Rápido e barato para classificação |
| planner       | `anthropic/claude-sonnet-4-6` | $3.00/M tok | Precisa de raciocínio              |
| cypher        | `anthropic/claude-sonnet-4-6` | $3.00/M tok | Geração de código requer precisão  |
| corrector     | `anthropic/claude-sonnet-4-6` | $3.00/M tok | Análise de erro + correção         |
| synthesizer   | `anthropic/claude-sonnet-4-6` | $3.00/M tok | Prosa analítica de qualidade       |
| extractMemory | `anthropic/claude-haiku-4-5`  | $0.25/M tok | Tarefa simples de extração         |
| summarization | `anthropic/claude-haiku-4-5`  | $0.25/M tok | Resumo de texto                    |

### Fallback

Se um modelo falha, o OpenRouter automaticamente tenta um fallback. Se todos falham, o nó lança exceção e o grafo roteia para tratamento de erro (guarda-costas vai para BLOCKED, executor vai para synthesizer com erro).

---

## Especificações relacionadas

- `docs/specs/AGT-01-langgraph-graph.md` — Definição do grafo LangGraph
- `docs/specs/AGT-02-guardrails-node.md` — Nó de guardrails
- `docs/specs/AGT-03-planner-node.md` — Nó de planejamento
- `docs/specs/AGT-04-cypher-node.md` — Nó de geração Cypher
- `docs/specs/AGT-05-executor-node.md` — Nó de execução Neo4j
- `docs/specs/AGT-06-corrector-node.md` — Nó de correção
- `docs/specs/AGT-07-synthesizer-node.md` — Nó de síntese
- `docs/specs/MEM-01-08` — Especificações de memória

---

_Orion · Victor Fernandes · 2026_
