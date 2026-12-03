# Decisões — Tarefa 4, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Duplicação da regra de elegibilidade (RN08) e tratamento de resolução entre `RideDetailComponent.retry()` e `rideDetailResolver` | código | aceito | — |
| 2 | (Sugestão promovida) Substituir `retriedResolution` + `currentResolution` por `linkedSignal(() => this.resolution())` em `RideDetailComponent` para reset automático em reutilização de rota | código (sugestão) | aceito | — |
