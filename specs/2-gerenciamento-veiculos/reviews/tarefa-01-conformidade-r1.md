<Parecer de Conformidade — Tarefa 1>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA5 — Normalização de placa (remove espaços/hífens, maiúsculas) e validação de padrão antigo (`AAA0000`/`AAA-0000`) e Mercosul (`AAA0A00`), rejeitando inválidos (na camada de validadores) | atendido | `apps/web/src/app/core/validators/vehicle.validators.ts:9-29`, `apps/web/src/app/core/validators/vehicle.validators.spec.ts:5-53` |
| CA7 — Validação de campos obrigatórios e faixa de vagas de 1 a 6 (na camada de modelo/validadores) | atendido | `apps/web/src/app/core/models/vehicle.model.ts:1-16`, `apps/web/src/app/core/validators/vehicle.validators.ts:34-47`, `apps/web/src/app/core/validators/vehicle.validators.spec.ts:55-100` |
| Glossário (`docs/architecture.md`) — Entidade `Vehicle` com `id`, `user_id`, `brand_model`, `color`, `plate`, `seats`, `created_at` | atendido | `apps/web/src/app/core/models/vehicle.model.ts:1-9` |
| CA1, CA2, CA3, CA4, CA6, CA8, CA9, CA10 — Fluxos de serviço, UI, listagem, persistência e abandono | fora desta tarefa | — |

## Apontamentos

</Parecer de Conformidade — Tarefa 1>