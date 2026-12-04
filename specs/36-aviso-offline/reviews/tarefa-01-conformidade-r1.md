</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 1>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Serviço global reativo detecta evento `window` `offline` e expõe estado offline | atendido | `apps/web/src/app/core/services/network-status.service.ts:12-24`, `apps/web/src/app/core/services/network-status.service.spec.ts:30-40` |
| CA3 — Serviço global retorna automaticamente para online no evento `window` `online` | atendido | `apps/web/src/app/core/services/network-status.service.ts:20-23`, `apps/web/src/app/core/services/network-status.service.spec.ts:42-54` |
| CA6 — Serviço lê `navigator.onLine` na inicialização para refletir estado offline desde o carregamento inicial | atendido | `apps/web/src/app/core/services/network-status.service.ts:8-10`, `apps/web/src/app/core/services/network-status.service.spec.ts:10-28` |

## Apontamentos
</Parecer de Conformidade — Tarefa 1>