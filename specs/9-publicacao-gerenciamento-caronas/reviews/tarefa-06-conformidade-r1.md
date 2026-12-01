</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 6>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA12 (publicar) — falha de rede/erro do servidor exibe erro, mantém formulário preenchido, nada é criado e botão volta a ficar habilitado | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:76-88`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.html:322-326`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts:339-397` |
| CA12 (publicar) — sem envio duplo enquanto a requisição está pendente | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:56-62`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts:399-438` |
| CA13 (publicar) — sessão expirada aciona interceptor 401, leva para o login e nenhuma carona é criada | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:77-79`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts:441-530` |

## Apontamentos

</Parecer de Conformidade — Tarefa 6>