# ROADMAP — Orion

> Ciclo de desenvolvimento: BA (spec) → DEV (TDD) → QA (testes) → DONE
> Consulte `docs/specs/` para detalhes de cada item.

---

## Status

| Símbolo | Significado      |
| ------- | ---------------- |
| 🔴      | Alta prioridade  |
| 🟡      | Média prioridade |
| 🟢      | Baixa prioridade |
| ⬜      | Pendente         |
| 🔄      | Em progresso     |
| ✅      | Concluído        |

---

## Pendentes

| #   | ID     | Descrição                                                                                     | Spec                                                  | Prioridade | Status |
| --- | ------ | --------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------- | ------ |
| 25  | FE-07  | Perguntas sugeridas — chips clicáveis na tela inicial (onboarding)                            | [FE-07](docs/specs/FE-07-suggested-questions.md)      | 🟢         | ⬜     |
| 40  | MEM-02 | Prisma schema: tabela `UserMemory`                                                            | [MEM-02](docs/specs/MEM-02-user-memory-schema.md)     | 🔴         | ✅     |
| 41  | MEM-03 | `PreferencesService` — CRUD em UserMemory                                                     | [MEM-03](docs/specs/MEM-03-preferences-service.md)    | 🔴         | ✅     |
| 42  | MEM-04 | `AgentState` evolui — adicionar userId, userContext, extractedPreferences, needsSummarization | [MEM-04](docs/specs/MEM-04-agent-state-evolution.md)  | 🔴         | ✅     |
| 43  | MEM-05 | Nó `extractMemory`                                                                            | [MEM-05](docs/specs/MEM-05-extract-memory-node.md)    | 🔴         | ✅     |
| 44  | MEM-06 | Nó `savePreferences`                                                                          | [MEM-06](docs/specs/MEM-06-save-preferences-node.md)  | 🟡         | ✅     |
| 45  | MEM-07 | `userContext` injetado nos prompts do planner e guardrails                                    | [MEM-07](docs/specs/MEM-07-user-context-injection.md) | 🔴         | ✅     |
| 46  | MEM-08 | Nó `summarize`                                                                                | [MEM-08](docs/specs/MEM-08-summarize-node.md)         | 🟡         | ✅     |
| 26  | QA-01  | Testes de integração — POST /api/query                                                        | [QA-01](docs/specs/QA-01-api-tests.md)                | 🔴         | ⬜     |
| 27  | QA-02  | Testes unitários — edge conditions                                                            | [QA-02](docs/specs/QA-02-unit-tests.md)               | 🟡         | ⬜     |
| 28  | QA-03  | Testes E2E Playwright                                                                         | [QA-03](docs/specs/QA-03-e2e-tests.md)                | 🟡         | ⬜     |
| 29  | DEM-01 | Script de demo                                                                                | [DEM-01](docs/specs/DEM-01-demo-script.md)            | 🔴         | ⬜     |
| 30  | DEM-02 | Diagrama de arquitetura                                                                       | [DEM-02](docs/specs/DEM-02-architecture-diagram.md)   | 🟡         | ⬜     |
| 31  | DEM-03 | README público                                                                                | [DEM-03](docs/specs/DEM-03-readme.md)                 | 🟡         | ⬜     |

---

## Ciclo de desenvolvimento por item

```
1. /ba-req [ID] → spec aprovada em docs/specs/
2. /api-endpoint ou /ai-agent ou /ui-page → TDD → implementar
3. /qa-test → testes escritos e passando
4. turbo typecheck && turbo lint → zero erros
5. ✅ marcar no ROADMAP → próximo item
```
