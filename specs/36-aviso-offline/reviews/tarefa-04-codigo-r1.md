<Parecer de Código — Tarefa 4>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts` (linhas 205–256 e 266–317 do diff), os dois novos casos de teste (`deve manter estado de erro quando Tentar novamente ocorre offline e carona não está em cache (CA4)` e `deve manter os detalhes da carona e a reserva confirmada visíveis quando a rede cai (CA1, CA4)`) aparecem duplicados em dois blocos `describe` distintos. Se os dois blocos não precisarem exercitar setups diferentes para esses mesmos cenários, vale manter em apenas um local para evitar manutenção duplicada.
- Em `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts` (`loadDriverRides`), o `catch` sem parâmetro já existia antes deste diff e exibe erro genérico quando `myRides().length === 0`. Diferente de `loadPassengerRequests()`, ele não filtra `SessionExpiredError`; caso seja desejável uniformizar no futuro, pode-se verificar `!(error instanceof SessionExpiredError)` também no fluxo do motorista.

## Evidências de Conformidade Arquitetural (`docs/architecture.md`)
- **Camada de dados e injeção (`§2` ID15, `§2.1`):** `MyRidesComponent`, `RideDetailComponent` e `rideDetailResolver` acessam dados exclusivamente via Services de `core/services/` (`RideService`, `RideRequestService`, `AuthService`, `NetworkStatusService`) injetados com `inject()`, sem chamadas diretas ao `HttpClient` ou SDK.
- **Signals como fonte de verdade (`§2` IDs 10–13):** `MyRidesComponent` decide pela exibição do erro bloqueante (`loadError`, `passengerLoadError`) consultando diretamente os signals de cache (`myRides().length === 0`, `passengerRequests().length === 0`). `RideDetailComponent` e `rideDetailResolver` leem `networkStatus.isOffline()`.
- **Resiliência offline no roteamento (`§6`):** `resolveRideDetail` recebeu `isOffline = false` mantendo retrocompatibilidade e retorna `{ status: 'error', rideId }` quando offline e sem cache, evitando redirecionamento indevido para `/not-found`.
- **Execução dos testes:** O comando `CI=true npm run test -w apps/web -- --watch=false --include="src/app/features/rides/pages/my-rides/my-rides.component.spec.ts" --include="src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts" --include="src/app/features/rides/resolvers/ride-detail.resolver.spec.ts"` concluiu a compilação do bundle Angular sem erros (`Application bundle generation complete`), mas a execução no Vitest falhou por limitação do sandbox (`[vitest-pool]: Failed to start forks worker ... Timeout waiting for worker to respond`), sem executar os casos de teste.

## Observações fora do escopo deste diff
- Nenhuma.
</Parecer de Código — Tarefa 4>