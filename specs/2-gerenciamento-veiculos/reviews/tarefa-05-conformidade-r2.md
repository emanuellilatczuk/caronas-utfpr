<Parecer de Conformidade — Tarefa 5>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA3 — Editar veículo livre, normalizar placa e refletir na listagem | atendido | [vehicles.component.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts), [vehicles.component.html](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html), [vehicles.component.spec.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts) |
| CA8 — Desabilitar botões Editar/Excluir e exibir aviso explicativo quando o veículo possui carona ativa (`open` ou `in_progress`), e exibir mensagem de bloqueio caso o serviço rejeite edição | atendido | [vehicles.component.html](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html), [vehicles.component.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts), [vehicle.service.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/core/services/vehicle.service.ts), [vehicles.component.spec.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts) |
| CA9 — Preservar dados do formulário e exibir mensagem amigável em falha de API ao editar | atendido | [vehicles.component.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts), [vehicles.component.spec.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts) |

## Apontamentos

Nenhum apontamento. A execução de `CI=true npm run test -w apps/web -- --watch=false --include="**/vehicles.component.spec.ts"` (fora do sandbox, após falha do worker do Vitest dentro do sandbox) concluiu com `17 passed (17)` em `vehicles.component.spec.ts`, comprovando todos os critérios da Tarefa 5 sem desvios de escopo.
</Parecer de Conformidade — Tarefa 5>