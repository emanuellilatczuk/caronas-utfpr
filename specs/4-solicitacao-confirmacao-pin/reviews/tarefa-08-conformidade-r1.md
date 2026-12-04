# Parecer de Conformidade — Tarefa 8 (Rodada 1)

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA2 / CA10 — Solicitação `accepted` sem `validated_at` e com carona `open` exibe **"Reserva Confirmada"**, PIN de 4 dígitos e botão **"Cancelar Reserva"** | atendido | `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html:144-218`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:59-67,214-219`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts:1416-1486` |
| CA5 / CA7 — Solicitação `accepted` com `validated_at` preenchido ou carona `in_progress` exibe badge **"Em andamento"** e oculta **"Cancelar Reserva"** | atendido | `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html:137-143,206-218`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:214-219`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts:1416-1486` |
| CA8 — Carona `completed` move o card para a seção **"Concluídas"** na aba **"Como passageiro"** (sem PIN e sem botão de cancelar) | atendido | `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html:224-273`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:68-72`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts:1488-1529` |
| CA2 / CA10 — Solicitações `rejected`, `expired`, `cancelled` (e `accepted` com carona `cancelled`) aparecem na seção **"Histórico"** | atendido | `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html:275-342`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:73-81`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts:1531-1600` |
| Tarefa 8 — Alternar para a aba **"Como passageiro"** recarrega `loadPassengerRequests()` | atendido | `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:146-151`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts:1602-1617` |

## Apontamentos
Nenhum apontamento. Suíte `CI=true npm run test -w apps/web -- --watch=false --include=src/app/features/rides/pages/my-rides/my-rides.component.spec.ts` executada com sucesso (`31 passed (31)`).
