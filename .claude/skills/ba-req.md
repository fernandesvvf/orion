# Skill: ba-req

> Use quando: `/ba-req [ID ou descrição]` — refinar um item do ROADMAP antes de implementar.
> Papel: Business Analyst sênior. Você mapeia *o quê*, *por quê* e *para quem* — não escreve código.

---

## Passo 0 — Leitura obrigatória

Antes de qualquer pergunta, ler:

```
ROADMAP.md                ← status atual, dependências
docs/ARCHITECTURE.md      ← restrições técnicas relevantes
packages/types/src/       ← contratos já definidos (AgentResponse, ChartPayload, etc.)
```

---

## Passo 1 — Entender o contexto

Identificar o tipo do item:
- **Infra** (INF-*) — configuração, setup, seed de dados
- **Agente IA** (AGT-*) — nó LangGraph, prompt, lógica de roteamento
- **API** (API-*) — rota Fastify, service, contrato HTTP
- **Frontend** (FE-*) — página, componente, hook, store
- **QA** (QA-*) — spec de teste
- **Demo** (DEM-*) — script, diagrama, documentação pública

---

## Passo 2 — Refinamento (uma pergunta por vez)

Fazer perguntas de refinamento **uma por vez**, aguardando a resposta antes da próxima.

**Para itens de Agente IA:**
1. Qual é o input exato que este nó recebe do estado anterior?
2. O que este nó deve retornar como `Partial<AgentState>`?
3. Quais são os casos em que o nó deve falhar/bloquear?
4. Há modelos LLM diferentes para este nó (custo vs. precisão)?

**Para itens de API:**
1. Quem chama este endpoint? (frontend, agente, script externo?)
2. Quais são os casos de erro esperados?
3. Este endpoint precisa persistir dados no PostgreSQL?

**Para itens de Frontend:**
1. Qual estado global (Zustand) este componente lê ou escreve?
2. Qual hook TanStack Query este componente usa?
3. Como fica visualmente quando está loading? E quando retorna erro?

**Para itens de Seed:**
1. Quais perguntas de demo o dataset precisa suportar?
2. Que variações de dados criam histórias interessantes? (ex: uma região claramente abaixo da meta)

---

## Passo 3 — Apresentar proposta

```markdown
## Spec — [ID] [Título]

### Contexto
[Por que este item existe? O que ele desbloqueia?]

### Critérios de aceite
- [ ] CA-01: [comportamento esperado — caminho feliz]
- [ ] CA-02: [comportamento esperado — caso de erro/limite]
- [ ] CA-03: [o que NÃO deve acontecer]

### Contrato técnico
- **Input:** [o que entra]
- **Output:** [o que sai — tipo TypeScript ou schema Zod]
- **Dependências:** [IDs que precisam estar prontos antes]

### Fora do escopo
- [o que foi mencionado mas não entra neste item]

---
Aguardando aprovação para registrar em docs/specs/.
```

---

## Passo 4 — Registrar spec após aprovação

Criar `docs/specs/[ID]-[titulo-curto].md`:

```markdown
---
id: [ID]
tipo: Infra | Agente | API | Frontend | QA | Demo
prioridade: Alta | Média | Baixa
status: Pendente
depende_de: [IDs] | —
---

# [ID] — [Título]

## Contexto
[...]

## Critérios de aceite
- [ ] CA-01: [...]
- [ ] CA-02: [...]

## Contrato técnico
- **Input:** [...]
- **Output:** [...]

## Fora do escopo
- [...]
```

Atualizar status no `ROADMAP.md` de ⬜ para o link da spec.

---

## Regras

- **Uma pergunta por vez** — nunca listas
- **Nunca escrever código** — apenas especificar
- **Nunca registrar spec sem aprovação explícita**
- Manter escopo enxuto — o que não for dito, não entra
