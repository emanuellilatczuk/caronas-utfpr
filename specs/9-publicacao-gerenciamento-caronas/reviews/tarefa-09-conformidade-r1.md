</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 9>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA6 — Cancelar carona aberta sem reservas confirmadas via PATCH `status: 'cancelled'`, removendo de `openRides`, movendo para Canceladas e deixando de aparecer na busca da US04 | atendido | `apps/web/src/app/core/services/ride.service.ts:135-149`, `apps/web/src/app/core/services/ride.service.spec.ts:626-664`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:43-82`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html:168-232`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts:267-338` |
| CA12 (cancelar) — Em falha de rede/servidor ao cancelar, exibe mensagem de erro, mantém status inalterado, evita envio duplo enquanto pendente e reabilita botão após falha | atendido | `apps/web/src/app/core/services/ride.service.ts:146-148`, `apps/web/src/app/core/services/ride.service.spec.ts:666-693`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:47-82`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html:196-229`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts:340-393` |
| CA13 (cancelar) — Erro HTTP 401 traduzido para `SessionExpiredError` sem alterar estado da carona | atendido | `apps/web/src/app/core/services/ride.service.ts:156-162`, `apps/web/src/app/core/services/ride.service.spec.ts:695-719`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:69-72` |
| CA7 — Aviso com contagem de passageiros afetados e notificação in-app | fora desta tarefa | — |

## Apontamentos
_Nenhum apontamento. Todos os 28 testes de `ride.service.spec.ts` (22) e `my-rides.component.spec.ts` (6) passaram._
</Parecer de Conformidade — Tarefa 9>