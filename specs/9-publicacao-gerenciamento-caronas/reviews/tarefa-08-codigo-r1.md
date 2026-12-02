<Parecer de Código — Tarefa 8>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.

## Sugestões (não bloqueiam)
- `apps/web/src/app/features/rides/pages/ride-history/ride-history.component.spec.ts`: o helper `flushRides` e o teste de erro fazem assertions explícitas sobre os endpoints auxiliares `/users`, `/vehicles` e `/reviews` disparados internamente por `RideService.getRides()`. Caso `RideService` altere essa composição no futuro (ex.: migração para Supabase na Entrega 3), esses testes precisarão ser atualizados junto — em testes de componente, mockar `RideService` ou manter apenas o contrato público reduziria esse acoplamento.
- `apps/web/src/app/core/services/ride.service.ts`: `history` deriva de `myRides()` (apenas caronas onde o usuário é motorista). Quando a US05/US07 incluir histórico também como passageiro, vale manter o contrato `history()` no `RideService` e evoluir apenas a fonte interna.

## Observações fora do escopo deste diff
Nenhuma.
</Parecer de Código — Tarefa 8>

Validação executada: `CI=true npm run test -w apps/web -- --watch=false --include src/app/core/services/ride.service.spec.ts --include src/app/features/rides/pages/ride-history/ride-history.component.spec.ts` — 2 arquivos, 22 testes passaram (19 em `ride.service.spec.ts`, 3 em `ride-history.component.spec.ts`).