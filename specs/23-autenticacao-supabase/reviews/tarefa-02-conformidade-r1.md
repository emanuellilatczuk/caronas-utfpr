</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 2>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA8 — Visitante não autenticado bloqueado em `/home`, `/profile`, `/profile/saved-routes` e redirecionado para `/login` | atendido | apps/web/src/app/core/guards/auth.guard.ts:10-23, apps/web/src/app/app.routes.ts:27-66, apps/web/src/app/app.routes.spec.ts:34-47 |
| CA9 — Usuário autenticado interceptado em `/login` e `/register` pelo `guestGuard` e redirecionado para `/home` | atendido | apps/web/src/app/core/guards/auth.guard.ts:30-42, apps/web/src/app/app.routes.ts:10-25, apps/web/src/app/app.routes.spec.ts:96-115 |
| CA10 — Guards aguardam resolução assíncrona de `supabase.auth.getSession()` no `F5` antes de decidir navegação | atendido | apps/web/src/app/core/services/auth.service.ts:22-40,106-113, apps/web/src/app/core/guards/auth.guard.ts:14,34, apps/web/src/app/core/services/auth.service.spec.ts:255-294, apps/web/src/app/core/guards/auth.guard.spec.ts:57-75,174-191 |
| CA14 — Falha de rede/timeout em `getSession()` no `F5` tratada sem travar, redirecionando para `/login` sem sessão válida | atendido | apps/web/src/app/core/services/auth.service.ts:106-113, apps/web/src/app/core/services/auth.service.spec.ts:296-320, apps/web/src/app/core/guards/auth.guard.spec.ts:94-112, apps/web/src/app/app.routes.spec.ts:117-130 |

## Apontamentos

_Nota de execução:_ `CI=true npm run test -w apps/web -- --watch=false --include '**/auth.service.spec.ts' --include '**/auth.guard.spec.ts' --include '**/app.routes.spec.ts'` executou com sucesso (`3 passed (3)`, `36 passed (36)`). O comando `CI=true npm run lint -w apps/web` foi cancelado após exceder 180s sem concluir no ambiente.
</Parecer de Conformidade — Tarefa 2>
