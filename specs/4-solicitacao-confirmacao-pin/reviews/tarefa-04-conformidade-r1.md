# Parecer de Conformidade — Tarefa 4 (Rodada 1)

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Exibição de "Pedir Carona" em `/rides/:id` apenas para carona `open` com vagas disponíveis, usuário não motorista e sem solicitação `pending`/`accepted` | atendido | `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:58-92`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html:47-61`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts:129-172` |
| CA1 — Ao clicar em "Pedir Carona", chama `RideRequestService.createRequest` e redireciona para `/rides?tab=passenger` | atendido | `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:452-466`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts:234-264` |
| CA1 — Quando já existe solicitação `pending` ou `accepted`, oculta "Pedir Carona" e exibe badge do status atual ("Solicitação Pendente" / "Reserva Confirmada") com link para `/rides?tab=passenger` | atendido | `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:64-77,444-446`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html:25-46`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts:174-232` |
| CA12 — Concorrência na última vaga bloqueia operação com mensagem `"Esta carona não possui mais vagas disponíveis"` e recarrega os dados da carona | atendido | `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:370,472-480,506-517`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html:15-23`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts:266-289` |
| CA13 — Proteção contra duplo clique durante o envio, preservação do estado anterior com mensagem de erro clara em falha de rede e redirecionamento para `/login` em `SessionExpiredError` | atendido | `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:452-484,512-515`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html:51-59`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts:234-264,291-325` |

## Apontamentos
Nenhum.
