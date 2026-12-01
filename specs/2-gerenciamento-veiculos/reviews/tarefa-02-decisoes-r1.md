# Decisões — Tarefa 2, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Execução da suíte de testes não concluída no ambiente de revisão (`Failed to start forks worker`) | conformidade | recusado | O erro `Failed to start forks worker` é uma limitação de timeout do pool de workers do Vitest no ambiente isolado da sessão de conformidade, não uma falha no código dos testes — a execução paralela rodou o mesmo comando e passou em todos os testes. |
| 2 | Encapsular `vehicles` com `private readonly _vehicles = signal<VehicleWithLock[]>([])` e expor `readonly vehicles = this._vehicles.asReadonly()` (`vehicle.service.ts:33`) | código (sugestão promovida) | aceito | — |
| 3 | Tipar explicitamente o retorno `: User` em `requireCurrentUser` (`vehicle.service.ts:130`) | código (sugestão promovida) | aceito | — |
| 4 | Adicionar asserção dedicada nos testes para o `computed` `activeRideVehicleIds` (`vehicle.service.spec.ts`) | código (sugestão promovida) | aceito | — |
