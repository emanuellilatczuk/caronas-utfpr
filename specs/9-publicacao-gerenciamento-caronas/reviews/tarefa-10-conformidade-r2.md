<Parecer de Conformidade — Tarefa 10>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA7 — Ao acionar "Cancelar Carona" em carona com reservas confirmadas (`accepted`), aviso mostra quantos passageiros serão afetados | atendido | `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:44-62`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html:289-301` |
| CA7 — Ao confirmar, status vira `cancelled` e é criada notificação in-app (`ride_cancelled`) para cada passageiro afetado (RN09) | atendido | `apps/web/src/app/core/services/ride.service.ts:154-195`, `apps/web/src/app/core/services/notification.service.ts:17-38` |
| CA7 — Ao desistir no aviso, nada muda (nenhuma requisição de cancelamento/notificação) | atendido | `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:64-72`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts:328-357` |
| CA12 / CA13 — Falha de rede/servidor ou 401 ao consultar passageiros afetados não abre diálogo com contagem falsa e trata `SessionExpiredError` | atendido | `apps/web/src/app/core/services/ride.service.ts:146-152`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:48-61`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html:101-109` |
| Premissas ("Assume que") e glossário (`architecture.md`) — Seed em `db.json`, `// TODO` de migração e `#4`, termos `ride_requests`, `accepted`, `notifications`, `ride_cancelled` | atendido | `apps/api/db.json:132-146`, `apps/web/src/app/core/models/notification.model.ts`, `apps/web/src/app/core/models/ride-request.model.ts`, `apps/web/src/app/core/services/notification.service.ts:8`, `apps/web/src/app/core/services/ride.service.ts:179` |
| Testes unitários da tarefa executados e passando (38/38 em 3 arquivos) | atendido | `notification.service.spec.ts` (2), `ride.service.spec.ts` (27), `my-rides.component.spec.ts` (9) |

## Apontamentos

</Parecer de Conformidade — Tarefa 10>