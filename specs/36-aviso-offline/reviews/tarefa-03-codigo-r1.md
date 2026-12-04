<Parecer de Código — Tarefa 3>
**Veredito:** APROVADO

## Resumo da Análise
- **Arquitetura e Camadas (`docs/architecture.md` §3.2):** `OfflineCacheService` foi criado em `apps/web/src/app/core/services/offline-cache.service.ts` e importa apenas modelos de `core/models/`. `AuthService`, `RideService` e `RideRequestService` consomem `OfflineCacheService` e `NetworkStatusService` exclusivamente via `inject()` (ID15), mantendo o estado reativo em Signals (§2).
- **Sustentabilidade e Isolamento:**
  - As chaves de cache são prefixadas (`passai_offline_cache:`) e escopadas por `userId` (e `rideId` quando aplicável), evitando colisão ou vazamento entre usuários no mesmo dispositivo.
  - `OfflineCacheService` trata ausência de `localStorage`, erros de quota na escrita e JSON corrompido na leitura retornando `null` sem quebrar o fluxo da aplicação.
  - `AuthService.logout()` executa `this.offlineCache.clearAll()` no bloco `finally`, garantindo limpeza mesmo em falha de rede no `signOut()`.
  - `apps/web/ngsw-config.json` configura `dataGroups` (`supabase-rest-read`) com estratégia `freshness` sem expor segredos ou URLs específicas de ambiente.
- **Testes:** Executado `CI=true npm run test -w apps/web -- --watch=false --include="**/offline-cache.service.spec.ts" --include="**/auth.service.spec.ts" --include="**/ride.service.spec.ts" --include="**/ride-request.service.spec.ts"` — **4 arquivos, 83 testes passaram**.

## Apontamentos (bloqueiam)
Nenhum.

## Sugestões (não bloqueiam)
- **`apps/web/src/app/core/services/ride-request.service.ts`:** Enquanto `RideService.updateRideStatus()` atualiza `OfflineCacheService` após mutação de estado em memória, os métodos de mutação de `RideRequestService` (`acceptRequest`, `rejectRequest`, `cancelRequest`, `validateBoardingPin`) atualizam apenas os Signals em memória sem regravar o `OfflineCacheService`. Se o usuário perder conexão logo após uma dessas ações antes de recarregar a lista, o cache no `localStorage` manterá o estado anterior até a próxima carga online.
- **`apps/web/ngsw-config.json`:** O `dataGroup` `supabase-rest-read` cacheia respostas REST em nível de Service Worker (`1d`). Como os dados são autenticados e `OfflineCacheService` é limpo no `logout()`, considere futuramente se o cache HTTP do SW para `/rest/v1/**` precisa de alguma estratégia de invalidação no logout em dispositivos compartilhados (hoje o `authGuard` já bloqueia acesso sem sessão).

## Observações fora do escopo deste diff
- Nenhuma.
</Parecer de Código — Tarefa 3>