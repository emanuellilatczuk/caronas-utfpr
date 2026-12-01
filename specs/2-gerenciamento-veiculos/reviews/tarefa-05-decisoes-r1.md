# Decisões — Tarefa 5, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Execução da suíte de testes falhou no ambiente antes de rodar os casos (`Failed to start forks worker`) | conformidade | recusado | Os testes passaram na execução do implementador (`16/16`) e o linter passou sem erros; a falha foi apenas timeout do worker do Vitest no ambiente isolado do revisor. |
| 2 | Exportar `ACTIVE_RIDES_LOCK_MESSAGE` de `VehicleService` e compará-la diretamente no `catch` de `VehiclesComponent` (`vehicles.component.ts:79-83`) | código (sugestão promovida) | aceito | — |
