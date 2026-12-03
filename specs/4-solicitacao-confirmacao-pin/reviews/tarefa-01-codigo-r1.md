# Parecer de Código — Tarefa 1 (Rodada 1)

**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.

## Sugestões (não bloqueiam)
- `apps/web/src/app/core/services/ride-request.service.ts:13-14,195-200` e `apps/web/src/app/core/services/ride.service.ts:28-33`: `SessionExpiredError` e `mapRequestHttpError` seguem o mesmo padrão de mapeamento HTTP de `RideService`. Quando mais services de domínio forem criados/refatorados, vale extrair `SessionExpiredError` e um helper `mapHttpError` para um arquivo compartilhado em `core/services/` (ou `core/errors/`), evitando acoplamento direto de `RideRequestService` a `ride.service.ts`.
- `apps/web/src/app/core/services/ride-request.service.ts:76-82`: Em `createRequest`, `passengerRequestsSignal` é atualizado antes de `await this.notificationService.notifyRequestReceived(...)`. Se o `POST` da notificação falhar, o catch relança `CREATE_REQUEST_ERROR_MESSAGE` mesmo com a solicitação já inserida no backend e no signal local. Considerar atualizar o signal após a sequência completa (ou isolar falha de notificação caso não deva abortar a criação já persistida).
- `apps/web/src/app/core/services/ride-request.service.ts:113-117`: Em `loadDriverRequests`, quando `this.authService.currentUser()` é `null`, o método retorna `[]` sem limpar `driverRequestsByRideSignal` (diferente de `loadPassengerRequests`, que faz `this.passengerRequestsSignal.set([])`). Limpar o signal por simetria evita estado residual em troca de sessão.

## Observações fora do escopo deste diff
- `apps/web/src/app/core/services/ride.service.ts:28-33`: `SessionExpiredError` atualmente reside dentro de `ride.service.ts`; candidata a extração em futura issue de refatoração/manutenção caso novos services continuem importando dela.

## Evidências verificadas
- **Arquitetura (`docs/architecture.md`):**
  - Camadas e dependências (§3.2): `ride-request.model.ts`, `notification.service.ts` e `ride-request.service.ts` permanecem estritamente em `core/`, sem importar `shared/` ou `features/`.
  - Padrões Angular (§2): Injeção exclusivamente via `inject()` (ID15); estado reativo em `signal()` + `.asReadonly()` (IDs 10–13); comunicação HTTP via `HttpClient` apontando para `${environment.supabaseUrl}/rest/v1/...` sem chaves/URLs hardcoded (§2.1, §5.3).
  - Modelagem e regras de dados (§2.1, §5.1, §5.4): Glossário em inglês (`ride_requests`, `ride_request_pins`, `notifications`, status e tipos alinhados); `loadDriverRequests` não consulta `ride_request_pins` (respeita isolamento de PIN/RN13); criação de notificações centralizada no `NotificationService` com helper privado `createNotification` evitando duplicação; cálculo de `expires_at` (RN22) e expiração preguiçosa na leitura (`loadPassengerRequests` / `loadDriverRequests`) alinhados ao §2.1.
- **Linter (`CI=true npm run lint -w apps/web`):** `All files pass linting.` (exit code 0).
- **Testes (`CI=true npm run test -w apps/web -- --watch=false`):** `Test Files 30 passed (30)`, `Tests 326 passed (326)` (exit code 0).
