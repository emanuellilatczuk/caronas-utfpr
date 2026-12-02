<Parecer de Código — Tarefa 10>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
- Nenhum.

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/core/services/ride.service.ts:161-177`, considerar o comportamento caso `notifyRideCancelled` falhe após o `PATCH` de cancelamento em `/rides/${rideId}` já ter sido persistido (atualmente o erro é lançado e `myRidesSignal` não é atualizado localmente para `cancelled`, o que pode ser tratado em refatoração futura caso haja necessidade de retry ou atualização otimista).

## Observações fora do escopo deste diff
- Nenhuma. (Os 38 testes em `notification.service.spec.ts` [2], `ride.service.spec.ts` [27] e `my-rides.component.spec.ts` [9] passaram após o último ajuste.)
</Parecer de Código — Tarefa 10>