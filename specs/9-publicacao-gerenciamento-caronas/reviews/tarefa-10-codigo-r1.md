<Parecer de Código — Tarefa 10>
**Veredito:** APONTAMENTOS

## Apontamentos (bloqueiam)
1. **Tratamento de erro engole falha silenciosamente ao consultar passageiros afetados** — `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:48-53`
   Regra violada: Critério arquitetural de tratamento de erro (não engolir falhas silenciosamente) e consistência com o fluxo de erro/sessão do `architecture.md` (seção 2.1 — `errorInterceptor` / `SessionExpiredError` usado no próprio `MyRidesComponent`).
   Prejuízo concreto: Se `countAffectedPassengers(ride.id)` falhar por erro de rede, erro 500 ou sessão expirada (401), o bloco `catch` descarta a exceção sem feedback e define `affectedPassengersCount` como `0`. O diálogo de confirmação é aberto sem o alerta de passageiros impactados, levando o motorista a cancelar a carona acreditando que não há passageiros confirmados.

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/core/services/ride.service.ts:151-157`, buscar `getAcceptedPassengerIds(rideId)` antes do `PATCH` em `/rides/${rideId}` reduz o risco de a carona ser persistida como `cancelled` no backend com `myRidesSignal` desatualizado caso a leitura de `ride_requests` falhe.
- Em `apps/web/src/app/core/services/ride.service.ts:171-173`, considerar filtrar `ride_requests` na query (`?ride_id=...&status=accepted`) para evitar carregar toda a tabela no cliente conforme o volume de solicitações aumentar.

## Observações fora do escopo deste diff
- Nenhuma. (Os 33 testes em `notification.service.spec.ts`, `ride.service.spec.ts` e `my-rides.component.spec.ts` passaram após a revisão.)
</Parecer de Código — Tarefa 10>