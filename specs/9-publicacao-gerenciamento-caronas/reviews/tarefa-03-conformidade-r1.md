</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 3>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA8 — Data/horário passado ou igual bloqueado no formulário e no serviço com mensagem exata | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:32,44`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.html:165-189`, `apps/web/src/app/core/services/ride.service.ts:52-55` |
| CA9 — Vagas fora de 1–6 e vagas > `seats` do veículo bloqueadas no formulário e no serviço com mensagens exatas | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:33,36`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.html:227-244`, `apps/web/src/app/core/services/ride.service.ts:57-71` |
| CA10 (veículo não selecionado) — Envio bloqueado com "Selecione um veículo cadastrado" | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:34`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.html:273-277`, `apps/web/src/app/core/services/ride.service.ts:48-50,65-68` |
| CA11 — Mensagens em português após blur em campos inválidos e botão "Publicar" desabilitado | atendido | `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.html:60-287`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts:138-249` |

## Apontamentos

</Parecer de Conformidade — Tarefa 3>