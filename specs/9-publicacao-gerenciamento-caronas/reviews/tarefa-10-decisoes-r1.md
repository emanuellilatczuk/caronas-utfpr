# Decisões — Tarefa 10, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Tratamento de erro engole falha silenciosamente ao consultar passageiros afetados em `my-rides.component.ts:48-53` | código | aceito | — |
| 2 | (Sugestão promovida) Buscar `getAcceptedPassengerIds(rideId)` antes do `PATCH` em `/rides/${rideId}` em `ride.service.ts:151-157` | código (sugestão) | aceito | Promovido pelo usuário na triagem |
| 3 | (Sugestão promovida) Filtrar `ride_requests` na query (`?ride_id=...&status=accepted`) em `ride.service.ts:171-173` | código (sugestão) | aceito | Promovido pelo usuário na triagem |
