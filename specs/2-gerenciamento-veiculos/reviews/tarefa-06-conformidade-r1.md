<Parecer de Conformidade — Tarefa 6>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA4 — Remoção permanente após confirmação em diálogo/modal (para veículo sem caronas ativas) | atendido | `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html:319-395`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts:119-161`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:687-716` |
| Abandono no meio — Cancelamento do diálogo de exclusão mantém o veículo intacto na listagem | atendido | `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html:370-378`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts:128-135`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:648-685` |
| CA8 — Bloqueio de exclusão para veículo com carona ativa (`open` ou `in_progress`) e exibição da mensagem de bloqueio | atendido | `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html:299-327`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts:119-122,153-157`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:754-780` |
| CA9 / Abandono no meio — Falha de rede ou erro na API exibe mensagem amigável, mantém veículo na lista e permite nova tentativa | atendido | `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html:359-367`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts:152-160`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:718-752` |
| Execução dos testes (`CI=true npm run test -w apps/web -- --watch=false --include="**/vehicles.component.spec.ts"`) | atendido | 1 arquivo, 21/21 testes aprovados |

## Apontamentos

</Parecer de Conformidade — Tarefa 6>