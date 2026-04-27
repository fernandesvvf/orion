# Skill: qa-fix

> Use quando: `/qa-fix [ID]` — reproduzir, corrigir e fechar um bug reportado.

---

## Passo 0 — Leitura obrigatória

```
docs/bugs-report.md     ← ler o bug alvo
docs/ARCHITECTURE.md    ← entender onde o fix deve acontecer
```

---

## Passo 1 — Identificar o bug

O usuário informa o ID: `/qa-fix BUG-3`.

Ler a entrada no `docs/bugs-report.md`:
- Passos para reproduzir
- Resultado atual vs. esperado
- Camada afetada (agente, API, frontend)

---

## Passo 2 — Reproduzir antes de corrigir

**Nunca corrigir sem reproduzir.**

```bash
# Bug de API
curl -X POST http://localhost:3001/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "..."}'

# Bug de agente — verificar LangSmith para trace do erro
# Bug de UI — abrir browser em modo headed
npx playwright test e2e/[spec].spec.ts --headed
```

---

## Passo 3 — Localizar causa raiz

Seguir a arquitetura:

```
Route (Zod) → Service → Agent → [guardrails → planner → cypher → executor → corrector → synthesizer]
                               ↘ Neo4j
Page → Hook → Component
```

Perguntas para localizar:
- É um bug de **validação**? → Checar Zod schema na route
- É um bug de **nó do agente**? → Checar o nó e o prompt correspondente
- É um bug de **Cypher inválido**? → Checar corrector, aumentar retries, ajustar prompt
- É um bug de **schema do grafo**? → Checar se o prompt do cypher node tem o schema atualizado
- É um bug de **UI**? → Checar o componente / hook / store Zustand

---

## Passo 4 — Corrigir

```bash
git checkout -b fix/[ID]-descricao-curta
```

Regras inegociáveis:
- `strict: true` — sem `any`
- Input do usuário nunca interpolado em Cypher
- Output do LLM sempre validado com Zod antes de retornar
- Guardrails sempre fail-safe

```bash
turbo typecheck && turbo lint
```

---

## Passo 5 — Confirmar com teste

1. Reproduzir os passos do bug → confirmar que o comportamento mudou
2. Se não existir spec cobrindo o bug, criar em `apps/web/e2e/`
3. Rodar spec novo: deve passar

---

## Passo 6 — Fechar o bug

```bash
git add [arquivos]
git commit -m "fix(scope): descrição — fecha [ID]"
git checkout develop && git merge --squash fix/[ID]-descricao-curta
git push origin develop
```

Atualizar `docs/bugs-report.md`:
```markdown
- **Status:** ✅ Corrigido
- **Fix:** [descrição do que foi alterado]
- **Confirmado por:** spec `e2e/[spec].spec.ts`
```

---

## Regras

- **Um bug por branch**
- **Só fechar** após: spec passando + reprodução manual confirmada
- Se o fix exigir feature nova → registrar no ROADMAP, avisar o usuário
- Se não conseguir reproduzir → marcar `🟡 Não reproduzível` e pedir mais informações
