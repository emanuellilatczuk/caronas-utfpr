<Parecer de Conformidade — Tarefa 4>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Cadastro com normalização de placa, atualização da lista `"Meus Veículos"` e limpeza do formulário | atendido | `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts:27-32,48-77`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html:54-181`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:194-233` |
| CA5 — Bloqueio de envio e mensagem `"Formato de placa inválido"` | atendido | `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts:30`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html:130-132,171`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:298-320` |
| CA6 — Bloqueio de salvamento e mensagem `"Esta placa já está cadastrada"` | atendido | `apps/web/src/app/core/services/vehicle.service.ts:15`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts:5,69-73`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html:44-52`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:322-350` |
| CA7 — Bloqueio e destaque visual de campos obrigatórios omitidos ou vagas fora de 1 a 6 | atendido | `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts:27-32,48-52`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html:70-165,171`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:235-296` |
| CA9 — Preservação dos dados no formulário e mensagem amigável em falha de API/rede | atendido | `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts:65-76`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:352-387` |
| CA10 — Descarte do preenchimento ao sair/destruir componente sem rascunho automático | atendido | `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts:27-32`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:389-417` |
| CA2, CA3, CA4, CA8 — Listagem inicial, edição, exclusão e bloqueio por caronas ativas | fora desta tarefa | — |

## Apontamentos
Nenhum apontamento.

**Evidência de testes:** `CI=true npm run test -w apps/web -- --watch=false --include="**/vehicles.component.spec.ts"` executado com sucesso (`Test Files 1 passed (1)`, `Tests 12 passed (12)`).
</Parecer de Conformidade — Tarefa 4>