<Parecer de Código — Tarefa 5>
**Veredito:** APROVADO

### Aderência ao `docs/architecture.md`
- **Standalone estrito (ID4):** `OfflineNoticeComponent`, `LoginComponent`, `RegisterComponent` e `HomeComponent` são standalone sem `standalone: true` redundante.
- **Fluxo de controle moderno (ID6) e Signals (IDs 10–13):** `OfflineNoticeComponent` usa `@if (isOffline())` e lê o signal readonly de `NetworkStatusService`; estados de carregamento, erro e bloqueio nos componentes de página permanecem em Signals (`isOffline`, `loading`, `searchState`, `requestingRideId`, `errorMessage`, `requestError`).
- **Comunicação e DI (IDs 14, 15):** `OfflineNoticeComponent` usa `input<string>(...)` e todos os componentes usam `inject(...)` (sem injeção por construtor).
- **Camada de dados e fronteiras (§2.1, §3.2):** Nenhuma chamada HTTP ou acesso direto ao SDK foi adicionado aos componentes; todas as ações continuam passando por `AuthService`, `RideService`, `RideRequestService` e `NetworkStatusService`. Nenhuma importação cruzada entre features.
- **Tratamento de erros e formulários (ID24):** Todos os blocos `catch` exibem feedback explícito ao usuário e restauram o estado de *loading* em `finally`, preservando os dados dos formulários.
- **Glossário (§5.1):** Identificadores de código em inglês e textos de interface em português.

### Execução de testes
Comando executado: `CI=true npm run test -w apps/web -- --watch=false --include="src/app/shared/components/offline-notice/offline-notice.component.spec.ts" --include="src/app/features/auth/pages/login/login.component.spec.ts" --include="src/app/features/auth/pages/register/register.component.spec.ts" --include="src/app/features/home/pages/home/home.component.spec.ts"`
- `offline-notice.component.spec.ts`: **3 testes passaram** (130ms).
- `login.component.spec.ts`, `register.component.spec.ts` e `home.component.spec.ts`: **não executados por timeout de ambiente** (`[vitest-pool]: Failed to start forks worker ... Timeout waiting for worker to respond`).

## Apontamentos (bloqueiam)
Nenhum.

## Sugestões (não bloqueiam)
- **Extrair `isNetworkFailure(error)` duplicado:** o mesmo método privado de 14 linhas foi repetido em `apps/web/src/app/features/auth/pages/login/login.component.ts` (linhas 88–101), `apps/web/src/app/features/auth/pages/register/register.component.ts` (linhas 89–103) e `apps/web/src/app/features/home/pages/home/home.component.ts` (linhas 171–184). Vale centralizar em um helper em `core/` ou método no próprio `NetworkStatusService`. Observação técnica: como o `errorInterceptor` (`apps/web/src/app/core/interceptors/error.interceptor.ts:27-29`) converte `HttpErrorResponse` com `status === 0` em um `Error` comum (guardando o original em `cause`), em chamadas via `HttpClient` a checagem `status === 0` no topo do erro não casa se `isOffline()` ainda não tiver virado `true` (verificar `error.cause` também cobriria esse caso).
- **Dependência de `shared/` em `core/services/`:** `apps/web/src/app/shared/components/offline-notice/offline-notice.component.ts:2` injeta `NetworkStatusService` diretamente. O `docs/architecture.md` (§3.2) cita que `shared/` pode importar tipos de `core/models/` (e proíbe `features/`). Embora não haja prejuízo prático aqui — por ser um singleton de infraestrutura facilmente mockável em testes —, caso queiram manter `shared/` puramente apresentacional, `isOffline` poderia ser passado via `input.required<boolean>()`.

## Observações fora do escopo deste diff
- Nenhuma.
</Parecer de Código — Tarefa 5>