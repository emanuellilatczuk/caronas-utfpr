<Parecer de Código — Tarefa 1>
**Veredito:** APONTAMENTOS

## Apontamentos (bloqueiam)
1. **Teste de integração da rota coringa (`**`) quebrado pela alteração em `app.routes.ts`** — `apps/web/src/app/app.routes.spec.ts:105-108` (causado por `apps/web/src/app/app.routes.ts:112-118`)
   Regra violada: `docs/architecture.md` §2 (Stack Tecnológica — Testes e Lint, ID33: suíte de testes executada via `npm run test -w apps/web`).
   Prejuízo concreto: A alteração de `path: '**'` de `redirectTo: 'home'` para `loadComponent: ... NotFoundComponent` em `apps/web/src/app/app.routes.ts:112-118` invalidou o teste existente `'deve redirecionar rota desconhecida (wildcard) para /home'` em `apps/web/src/app/app.routes.spec.ts:105-108`, que ainda espera `expect(router.url).toBe('/home')`. Na execução de `CI=true npm run test -w apps/web -- --watch=false`, esse teste falhou e a suíte saiu com código 1. É necessário atualizar esse teste em `app.routes.spec.ts` para refletir o novo comportamento da rota coringa (ou remover a asserção obsoleta, já que `not-found.component.spec.ts` passou a cobrir esse fluxo).

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/app.routes.ts:105-118`, as rotas `'not-found'` e `'**'` repetem a mesma função `loadComponent`. Se desejar evitar duplicação, pode-se extrair uma função auxiliar local `loadNotFoundComponent` no próprio arquivo de rotas.
- Quando a história for concluída, lembrar de consolidar a rota `/not-found` no mapa de rotas de `docs/architecture.md` (§6).

## Observações fora do escopo deste diff
- Na execução completa de `CI=true npm run test -w apps/web -- --watch=false`, ocorreram outros 2 timeouts de 5000ms não relacionados a este diff (`apps/web/src/app/app.routes.spec.ts:131` e `apps/web/src/app/features/saved-routes/pages/saved-routes/saved-routes.component.spec.ts:286`), possivelmente por carga de CPU durante a execução da suíte completa.
- `CI=true npm run lint -w apps/web` passou sem erros (`All files pass linting.`).
- Todos os 4 testes de `apps/web/src/app/shared/pages/not-found/not-found.component.spec.ts` passaram, e a implementação de `NotFoundComponent` respeita standalone estrito (sem `standalone: true` redundante), `OnPush`, tokens semânticos do Tailwind, lazy loading e isolamento de camadas (`shared/` sem importar `features/`).
</Parecer de Código — Tarefa 1>
