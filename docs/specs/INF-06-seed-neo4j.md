---
id: INF-06
tipo: Infra
prioridade: Alta
status: Pendente
depende_de: INF-05
---

# INF-06 — Seed Neo4j — Dataset Rico de Vendas

## Contexto
O seed popula o Neo4j com dados fictícios de vendas para suportar a demo e os testes automatizados. Deve ser determinístico: mesmos IDs, mesmos valores, mesma estrutura a cada execução. O dataset precisa ter variações intencionais de performance entre regiões/equipes para que as perguntas da demo sejam visualmente interessantes.

## Critérios de aceite
- [ ] CA-01: IDs fixos (hardcoded) — nunca gerados com `uuid()` ou `randomUUID()` em runtime
- [ ] CA-02: `MATCH (n) DETACH DELETE n` executado no início — seed é idempotente
- [ ] CA-03: 5 regiões, 10 equipes (2 por região), 30 vendedores (3 por equipe), 600 vendas (20 por vendedor)
- [ ] CA-04: Vendas distribuídas igualmente entre Q1–Q4 (5 por quarter por vendedor)
- [ ] CA-05: Ao menos uma região com performance claramente abaixo da meta (< 60%) para demo interessante
- [ ] CA-06: Metas definidas para todas as equipes em todos os quarters
- [ ] CA-07: Todos os tipos de canal (`online`, `presencial`, `parceiro`) e segmento (`enterprise`, `mid-market`, `SMB`) presentes
- [ ] CA-08: Script executável via `npm run seed:neo4j` a partir de `apps/api`
- [ ] CA-09: Log de confirmação ao final: `✅ Seed concluído — X nós criados`

## Contrato técnico
- **Input:** `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD` do `config.ts`
- **Output:** grafo populado, mesmo estado a cada execução
- **Arquivo:** `apps/api/src/scripts/seed-neo4j.ts`
- **Dependências:** INF-05 ✅

## Variações intencionais de performance
| Região | Performance vs Meta |
|---|---|
| Sudeste | ~120% (líder) |
| Sul | ~95% (dentro da meta) |
| Centro-Oeste | ~85% (abaixo, mas ok) |
| Nordeste | ~55% (claramente abaixo) |
| Norte | ~70% (abaixo) |

## Fora do escopo
- Dados de múltiplos anos (apenas 2025)
- Variações de preço por período
- Dados de custo ou margem
