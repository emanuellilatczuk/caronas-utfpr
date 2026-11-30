<Parecer de Conformidade — Tarefa 6>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA8 — Proteção de rotas internas (`/home`, `/profile`, `/profile/saved-routes` e demais) via `authGuard` redirecionando para `/login` | atendido (validado nas suítes existentes) | `apps/web/src/app/core/guards/auth.guard.spec.ts`, `apps/web/src/app/app.routes.spec.ts` |
| CA10 — Restauração assíncrona de sessão no `F5` aguardando `getSession()` antes da avaliação dos guards | atendido (validado nas suítes existentes e mock compatível no spec) | `apps/web/src/app/core/guards/auth.guard.spec.ts`, `apps/web/src/app/features/profile/pages/profile-menu/profile-menu.component.spec.ts:42` |
| CA13 — Ao clicar em sair (logout), encerra a sessão no Supabase Auth (`await authService.logout()`), limpa o estado local e redireciona para `/login` | atendido | `apps/web/src/app/features/profile/pages/profile-menu/profile-menu.component.ts:29-32`, `apps/web/src/app/features/profile/pages/profile-menu/profile-menu.component.spec.ts:152-180` |
| Ausência de usuário fixo/hardcoded ou chaves legadas (`passai_user`/`passai_token`) no `localStorage`, consumindo `authService.currentUser()` | atendido | `apps/web/src/app/features/profile/pages/profile-menu/profile-menu.component.ts:15`, `apps/web/src/` (grep sem ocorrências) |

## Apontamentos

Nenhum apontamento.

### Evidências de execução
- `CI=true npm run test -w apps/web -- --watch=false --include '**/profile-menu.component.spec.ts'`: 1 arquivo, 6 testes passaram.
- `CI=true npm run test -w apps/web -- --watch=false`: 18 arquivos, 167 testes passaram.
- `CI=true npm run lint -w apps/web`: passou sem erros (`All files pass linting.`).
- `grep -rn "passai_user\|passai_token" apps/web/src/ || true` e `grep -rn "localStorage" apps/web/src/ || true`: nenhuma ocorrência encontrada.
</Parecer de Conformidade — Tarefa 6>
