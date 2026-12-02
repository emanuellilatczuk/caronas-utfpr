</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 6>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA12 (publicar) — falha de rede/erro do servidor exibe mensagem de erro, mantém dados do formulário, nada é criado e botão volta a ficar habilitado | atendido | `apps/web/src/app/core/services/ride.service.ts:102-110`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:89-101`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.html:322-326`, `apps/web/src/app/core/services/ride.service.spec.ts:479-495`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts:347-402` |
| CA12 (publicar) — sem envio duplo enquanto a requisição está pendente | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:56-61`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts:404-443` |
| CA13 (publicar) — sessão expirada aciona interceptor 401, leva para o login e nenhuma carona é criada (sem exibir sucesso ou erro genérico) | atendido | `apps/web/src/app/core/services/ride.service.ts:26-31,105-107`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:90-92`, `apps/web/src/app/core/services/ride.service.spec.ts:463-477`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts:446-527` |

## Apontamentos

</Parecer de Conformidade — Tarefa 6>