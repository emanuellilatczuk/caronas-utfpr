<Parecer de Conformidade — Tarefa 10>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA7 — Aviso mostra quantos passageiros serão afetados ao acionar "Cancelar Carona" | atendido | `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:44-56`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html:279-291` |
| CA7 — Ao confirmar, status vira `cancelled` e é criada notificação in-app (`ride_cancelled`) para cada passageiro afetado (RN09) | atendido | `apps/web/src/app/core/services/ride.service.ts:149-163`, `apps/web/src/app/core/services/notification.service.ts:17-38` |
| CA7 — Ao desistir no aviso, nada muda (nenhuma requisição de cancelamento/notificação) | atendido | `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:58-66`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts:329-358` |
| Premissas ("Assume que") — Seed de reserva e notificações no `db.json` com `// TODO` de migração e `#4` | atendido | `apps/api/db.json:132-146`, `apps/web/src/app/core/services/notification.service.ts:8`, `apps/web/src/app/core/services/ride.service.ts:178` |
| Testes unitários da tarefa executados e passando (33/33 em 3 arquivos) | atendido | `notification.service.spec.ts` (2), `ride.service.spec.ts` (24), `my-rides.component.spec.ts` (7) |

## Apontamentos

</Parecer de Conformidade — Tarefa 10>