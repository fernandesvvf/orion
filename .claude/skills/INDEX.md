# Skills Index — Orion

> Leia este índice para decidir qual skill carregar antes de começar uma tarefa.
> Carregar apenas a skill relevante — não carregar todas de uma vez.

---

## Ciclo de desenvolvimento

```
/ba-req [ID]     → spec aprovada em docs/specs/
/api-endpoint    → TDD → implementar (backend)
/ai-agent        → TDD → implementar (agente LangGraph)
/ui-page         → TDD → implementar (frontend)
/qa-test [ID]    → specs E2E escritas e passando
/qa-fix [BUG-N]  → reproduzir, corrigir, confirmar
turbo typecheck && turbo lint → zero erros
✅ marcar no ROADMAP → próximo item
```

---

## Routing table

| Tarefa | Skill |
|---|---|
| Refinar um item do ROADMAP antes de implementar | `ba-req` |
| Criar ou editar rota Fastify, service, Prisma | `api-endpoint` |
| Editar grafo LangGraph, nós, guardrails, prompts, Cypher | `ai-agent` |
| Criar página Next.js, hook TanStack Query, Zustand store | `ui-page` |
| Criar componente React (UI ou domínio), DynamicChart | `ui-component` |
| Popular Neo4j com dados de vendas, rodar seed | `seed` |
| Testes de integração ou unitários no backend | `api-testing` |
| Testes de componente, hook ou E2E Playwright | `ui-testing` |
| Escrever specs E2E para item recém-implementado | `qa-test` |
| Reproduzir e corrigir bug reportado | `qa-fix` |
| Deploy, CI/CD, infra Docker, Railway, Vercel | `devops` |

---

## Skills disponíveis

| Arquivo | Conteúdo |
|---|---|
| [`ba-req.md`](ba-req.md) | Refinamento de requisito — spec antes de implementar |
| [`api-endpoint.md`](api-endpoint.md) | Template Fastify route + service, checklist de segurança |
| [`ai-agent.md`](ai-agent.md) | Grafo LangGraph, nós, guardrails fail-safe, prompts versionados |
| [`ui-page.md`](ui-page.md) | Pages Next.js, hooks TanStack Query, Zustand conversation store |
| [`ui-component.md`](ui-component.md) | DynamicChart, ChatPanel, ChartPanel, estética Orion |
| [`seed.md`](seed.md) | Script Neo4j seed — grafo de vendas com dataset rico |
| [`api-testing.md`](api-testing.md) | Vitest integração e unitário — TDD para backend e agente |
| [`ui-testing.md`](ui-testing.md) | Testing Library + Playwright — componentes, hooks, E2E |
| [`qa-test.md`](qa-test.md) | Specs E2E por domínio — chat, guardrails, chart, history |
| [`qa-fix.md`](qa-fix.md) | Protocolo de reprodução e correção de bugs |
| [`devops.md`](devops.md) | Docker Compose, migrations, Railway, Vercel, troubleshooting |
