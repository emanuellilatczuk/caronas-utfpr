<Parecer de Conformidade — Tarefa 5>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA3 — Motorista `female` vê opção "Modo Elas por Elas" e cria carona com `women_only = true` | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.html:300`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:24`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:70`, `apps/web/src/app/core/services/ride.service.ts:89`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts:293`, `apps/web/src/app/core/services/ride.service.spec.ts:416` |
| CA3 — Motorista com gênero diferente de `female` não vê a opção e serviço rejeita criação com `women_only = true` sem POST | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.html:300`, `apps/web/src/app/core/services/ride.service.ts:51`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts:325`, `apps/web/src/app/core/services/ride.service.spec.ts:441` |

## Apontamentos

</Parecer de Conformidade — Tarefa 5>