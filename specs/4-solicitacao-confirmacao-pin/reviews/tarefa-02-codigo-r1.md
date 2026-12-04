# Parecer de Código — Tarefa 2 (Rodada 1)

**Veredito:** APROVADO

### Evidências verificadas
- **Diff analisado:** `git diff 13573efe0281bc496008bea9ff391db66d0e1904` (`ride-request.service.ts`, `ride-request.service.spec.ts`, `ride.service.ts`, `ride.service.spec.ts`)
- **Testes:** `CI=true npm run test -w apps/web -- --watch=false` → `Test Files 30 passed (30)`, `Tests 341 passed (341)` (exit code 0)
- **Linter:** `CI=true npm run lint -w apps/web` → `All files pass linting.` (exit code 0)

### Conformidade com `docs/architecture.md`
- **Camada de Dados (§2.1):** Todo acesso REST e RPC (`validate_boarding_pin`) permanece encapsulado nos Services em `core/services/`, usando `HttpClient` com `inject()` (ID15) e sem uso do SDK do Supabase fora do `AuthService`.
- **Signals como fonte de verdade (§2):** `inProgressRides` em `RideService` usa `computed()`, e as atualizações de `myRidesSignal`, `driverRequestsByRideSignal` e `passengerRequestsSignal` ocorrem somente após confirmação do servidor (sem atualização otimista).
- **Regras de domínio e banco (§5.4 RLS):**
  - `RideRequestService.acceptRequest` e `cancelRequest` não alteram `rides.available_seats` manualmente (delegam ao banco).
  - `RideRequestService` não lê nem cria `ride_request_pins`; `validateBoardingPin` chama apenas a RPC `validate_boarding_pin` retornando `boolean`.
  - Notificações (`request_rejected`, `booking_cancelled`) são disparadas exclusivamente via `NotificationService`.
- **Tratamento de erros:** HTTP 401 é mapeado para `SessionExpiredError`; erro de última vaga disputada é traduzido para `'Esta carona não possui mais vagas disponíveis'`; falhas de rede/servidor propagam erro amigável em português sem engolir falhas.
- **Testes:** Validam contratos HTTP públicos (`HttpTestingController`) e signals públicos sem acoplamento a detalhes internos.

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante.

## Sugestões (não bloqueiam)
- Em `RideRequestService.patchRequestStatus` (`apps/web/src/app/core/services/ride-request.service.ts:532-547`) e `RideService.patchRideStatus` (`apps/web/src/app/core/services/ride.service.ts:199-214`), considerar validar explicitamente `if (!rows[0])` antes de retornar para evitar `TypeError` caso o servidor retorne array vazio (ex.: registro inexistente ou bloqueado por RLS).
- `mapRequestHttpError` (`ride-request.service.ts`) e `mapRideHttpError` (`ride.service.ts`) compartilham a tradução básica de `HttpErrorResponse` (401 → `SessionExpiredError` e fallback). Caso outros services passem a adotar o mesmo padrão, pode-se extrair um helper compartilhado em `core/services/` em uma refatoração futura.

## Observações fora do escopo deste diff
- Nenhuma observação estrutural fora do escopo detectada neste diff.
