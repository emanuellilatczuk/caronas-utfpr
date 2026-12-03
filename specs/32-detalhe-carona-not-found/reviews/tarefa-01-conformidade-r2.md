<Parecer de Conformidade — Tarefa 1>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA4 — Endereço inválido exibe "Página não encontrada" com link/botão para `/home` (Visitante e Usuário autenticado) | atendido | `apps/web/src/app/shared/pages/not-found/not-found.component.html:7-20`, `apps/web/src/app/app.routes.ts:4-7,110-117`, `apps/web/src/app/shared/pages/not-found/not-found.component.spec.ts:18-70`, `apps/web/src/app/app.routes.spec.ts:107-112` |
| CA5 — Visitante não autenticado em "Página não encontrada" ao clicar para `/home` é redirecionado para `/login` pelo guard | atendido | `apps/web/src/app/shared/pages/not-found/not-found.component.html:15-20`, `apps/web/src/app/app.routes.ts:32-38`, `apps/web/src/app/shared/pages/not-found/not-found.component.spec.ts:72-84` |
| Abandono no meio — Navegação de visitante para rota inválida (página pública sem dados internos; `/home` redireciona para `/login`) | atendido | `apps/web/src/app/shared/pages/not-found/not-found.component.ts:1-10`, `apps/web/src/app/app.routes.ts:110-117` |
| CA1, CA2, CA3, CA6, CA7 | fora desta tarefa | — |

## Apontamentos

*(Sem apontamentos. O apontamento da Rodada 1 em `apps/web/src/app/app.routes.spec.ts:107-112` foi corrigido: na execução de `CI=true npm run test -w apps/web -- --watch=false`, os 14 testes de `app.routes.spec.ts` e os 4 testes de `not-found.component.spec.ts` passaram; observou-se apenas erro de infraestrutura do Vitest — `Worker exited unexpectedly with signal SIGTERM during stopping state` ao finalizar o worker após `days-selector.component.spec.ts`, sem falha nos testes da tarefa.)*
</Parecer de Conformidade — Tarefa 1>
