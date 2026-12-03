<Parecer de Conformidade — Tarefa 2>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Busca de carona existente por ID retornando `Ride` hidratada com `driver` (nome, avatar, gênero e nota média, sem telefone/contato) e `vehicle` (marca/modelo e cor, sem placa) | atendido | `apps/web/src/app/core/services/ride.service.ts:205-231`, `apps/web/src/app/core/services/ride.service.ts:327-376`, `apps/web/src/app/core/services/ride.service.spec.ts:959-1027` |
| CA3 — Retorno de `null` quando a carona não existe (resposta vazia `[]` ou HTTP 404) para suportar redirecionamento para "Página não encontrada" | atendido | `apps/web/src/app/core/services/ride.service.ts:212-215`, `apps/web/src/app/core/services/ride.service.ts:234-236`, `apps/web/src/app/core/services/ride.service.spec.ts:1029-1045` |
| CA6 — Propagação de erro em HTTP 500 ou falha de rede (sem mascarar como `null` / "Página não encontrada") | atendido | `apps/web/src/app/core/services/ride.service.ts:241`, `apps/web/src/app/core/services/ride.service.spec.ts:1056-1071` |
| CA7 — Lançamento de `SessionExpiredError` em HTTP 401 para bloqueio e redirecionamento a `/login` | atendido | `apps/web/src/app/core/services/ride.service.ts:237-239`, `apps/web/src/app/core/services/ride.service.spec.ts:1047-1054` |
| CA2, CA4, CA5 — Restrição de rota no Modo Elas por Elas, rota wildcard e redirecionamento de visitante em `/home` | fora desta tarefa | — |

## Apontamentos

*(Sem apontamentos. Nota de execução dos testes: na execução da suíte completa `CI=true npm run test -w apps/web -- --watch=false`, um worker do Vitest encerrou com `SIGTERM` antes de concluir todos os arquivos; na execução focada `CI=true npm run test -w apps/web -- --watch=false --include src/app/core/services/ride.service.spec.ts`, os 34 testes de `ride.service.spec.ts` rodaram e passaram integralmente.)*
</Parecer de Conformidade — Tarefa 2>
