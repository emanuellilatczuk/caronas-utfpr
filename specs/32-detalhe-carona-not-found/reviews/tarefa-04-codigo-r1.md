<Parecer de Código — Tarefa 4>
**Veredito:** APONTAMENTOS

## Apontamentos (bloqueiam)
1. **Duplicação da regra de elegibilidade (RN08) e tratamento de resolução entre o componente e o resolver** — `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:62-75`
   Regra violada: Critério de qualidade/sustentabilidade (não duplicar regra de negócio já existente no repositório; ver `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts:28-44`).
   Prejuízo concreto: A verificação de carona inexistente, restrição do Modo Elas por Elas (`ride.women_only && currentUser()?.gender !== 'female'`) e mapeamento de `SessionExpiredError` para `/login` e `/not-found` estão replicados em `RideDetailComponent.retry()`. Qualquer alteração futura nessa regra (ou na forma de validar acesso à carona) exige atualização em dois pontos distintos, com risco de dessincronização entre o carregamento inicial da rota e o recarregamento após erro. Recomenda-se extrair um helper compartilhado na feature (ex.: junto ao `ride-detail.resolver.ts`) ou reutilizar a mesma função de resolução.

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:30-33`, considerar substituir `retriedResolution = signal(...)` + `currentResolution = computed(...)` por `linkedSignal(() => this.resolution())`. Como o Angular Router reutiliza a mesma instância do componente ao navegar diretamente de `/rides/:id1` para `/rides/:id2`, um `retriedResolution` preenchido na carona anterior continuaria sobrepondo a nova `resolution()` vinda da rota se não for resetado.
- Quanto aos demais aspectos do `docs/architecture.md`, o código está aderente: componente standalone sem flag redundante (ID4), controle de fluxo moderno `@if`/`@else` (ID6), `inject()` sem construtor (ID15), `Signals` (`input()`, `signal()`, `computed()`) (IDs 10–13), `DatePipe` (ID8), tokens de design no Tailwind (ID5), acesso a dados apenas via `RideService` (§2.1) e rota lazy com `authGuard` e `resolve` (§4).

## Observações fora do escopo deste diff
- `CI=true npm run lint -w apps/web` passou integralmente (`All files pass linting.`).
- Na execução isolada `CI=true npm run test -w apps/web -- --watch=false --include="**/ride-detail.component.spec.ts"`, os 8 testes de `RideDetailComponent` passaram (`565ms`).
- Na execução completa `CI=true npm run test -w apps/web -- --watch=false`, ocorreram falhas/timeouts em suítes pré-existentes (`ride-history.component.spec.ts`, `login.component.spec.ts`, `profile-menu.component.spec.ts`) e erro de encerramento de worker (`SIGTERM` em `app.spec.ts`), que merecem investigação em Issue de manutenção dedicada.
</Parecer de Código — Tarefa 4>
