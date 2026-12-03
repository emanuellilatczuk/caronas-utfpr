# Parecer de Código — Tarefa 8 (Rodada 1)

**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante encontrado.

Verificação contra `docs/architecture.md`:
- **Camadas (§2.1, §3.2):** `MyRidesComponent` (`apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts`) consome exclusivamente o `RideRequestService` (`this.rideRequestService.passengerRequests` e `this.loadPassengerRequests()`), sem chamadas HTTP diretas.
- **Padrões Angular (§2):** Uso de Signals (`computed()` para `activePassengerRequests`, `completedPassengerRequests`, `historyPassengerRequests`), fluxo de controle moderno (`@if`, `@else if`, `@else`, `@switch`/`@case`/`@default`, `@for` com `track request.id`) e `DatePipe` declarativo em `my-rides.component.html`.
- **Segurança e tratamento de erros (§2.1, §5.3):** Nenhum segredo ou URL hardcoded; `selectTab('passenger')` delega a `loadPassengerRequests()`, que já trata `SessionExpiredError` e registra `passengerLoadError` em falhas.
- **Testes e Linter (§2):**
  - `CI=true npm run lint -w apps/web`: passou (`All files pass linting.`).
  - `CI=true npm run test -w apps/web -- --watch=false --include=src/app/features/rides/pages/my-rides/my-rides.component.spec.ts`: passou (`Test Files 1 passed (1)`, `Tests 31 passed (31)`).

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html`, a estrutura de título/motorista/data do card (`request.ride`) se repete nas três seções (`activePassengerRequests`, `completedPassengerRequests`, `historyPassengerRequests`). Caso os cards de passageiro ganhem mais campos futuramente (ex.: botão de avaliação na US07), vale extrair um subcomponente de card ou `@let`/template auxiliar para evitar divergência visual.

## Observações fora do escopo deste diff
- Nos testes (`my-rides.component.spec.ts`), o `AuthService` instancia múltiplos `GoTrueClient` no contexto de teste (aviso pré-existente em `stderr`: `Multiple GoTrueClient instances detected in the same browser context`). Candidato a issue de manutenção para isolar/mockar o cliente Supabase em testes de componente.
