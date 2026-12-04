</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 6>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA2 — Botões desabilitados (`[disabled]`) e mensagem explicativa visível offline em `/rides/new` | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.html:396`, `ride-form.component.html:407`, `ride-form.component.ts:66` |
| CA2 — Botão solicitar reserva desabilitado e mensagem explicativa visível offline em `/rides/:id` | atendido | `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html:266`, `ride-detail.component.html:277`, `ride-detail.component.ts:112` |
| CA2 — Ações de viagem/solicitação desabilitadas e aviso visível offline em `/rides` (aceitar/recusar, validar PIN, iniciar/finalizar/cancelar viagem, cancelar solicitação) | atendido | `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html:14`, `my-rides.component.html:198-214`, `my-rides.component.html:371`, `my-rides.component.html:445-716`, `my-rides.component.html:870-943`, `my-rides.component.ts:166-496` |
| CA3 — Reabilitação automática dos botões e remoção do aviso ao restabelecer conexão (`online`) | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts:809-814`, `ride-detail.component.spec.ts:629-633`, `my-rides.component.spec.ts:267-299` |
| CA5 — Saída imediata de *loading*, preservação dos dados preenchidos e mensagem clara de erro de conexão quando a rede cai durante a requisição | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:96-126`, `ride-detail.component.ts:130-216`, `my-rides.component.ts:220-551` |

## Apontamentos
_Nenhum apontamento. Todos os critérios da tarefa foram atendidos e validados nos testes automatizados (`ride-form.component.spec.ts`: 16/16; `ride-detail.component.spec.ts`: 26/26; `my-rides.component.spec.ts`: 36/36)._
</Parecer de Conformidade — Tarefa 6>