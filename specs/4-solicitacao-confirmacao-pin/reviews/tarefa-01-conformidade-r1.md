# Parecer de Conformidade — Tarefa 1 (Rodada 1)

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Cálculo dinâmico de `expires_at` nas 4 faixas da RN22 (`>48h → 24h`, `12h–48h → 6h`, `2h–12h → 1h`, `<2h → 15min`) | atendido | `apps/web/src/app/core/services/ride-request.service.ts:21-38`, `apps/web/src/app/core/services/ride-request.service.spec.ts:98-136` |
| CA1 — Criação de solicitação com status `pending` e envio de notificação `request_received` ao motorista | atendido | `apps/web/src/app/core/services/ride-request.service.ts:55-82`, `apps/web/src/app/core/services/notification.service.ts:43-49`, `apps/web/src/app/core/services/ride-request.service.spec.ts:138-175`, `apps/web/src/app/core/services/notification.service.spec.ts:54-74` |
| CA11 — Expiração automática de solicitações `pending` vencidas para `expired` ao carregar e envio de notificação `request_expired` ao passageiro | atendido | `apps/web/src/app/core/services/ride-request.service.ts:84-175`, `apps/web/src/app/core/services/notification.service.ts:59-64`, `apps/web/src/app/core/services/ride-request.service.spec.ts:194-324`, `apps/web/src/app/core/services/notification.service.spec.ts:76-95` |
| Ampliação do `NotificationService` e modelos de solicitação alinhados ao glossário (`docs/architecture.md` §5.1) | atendido | `apps/web/src/app/core/models/ride-request.model.ts:1-40`, `apps/web/src/app/core/services/notification.service.ts:43-95`, `apps/web/src/app/core/services/notification.service.spec.ts:54-133` |
| Suíte de testes executada (`CI=true npm run test -w apps/web -- --watch=false`) | atendido | `30` arquivos / `326` testes aprovados (`notification.service.spec.ts`: 6 testes; `ride-request.service.spec.ts`: 9 testes) |

## Apontamentos
Nenhum.
