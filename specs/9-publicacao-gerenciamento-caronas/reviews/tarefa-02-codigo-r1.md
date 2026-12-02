<Parecer de Código — Tarefa 2>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante.

## Sugestões (não bloqueiam)
- `apps/web/src/app/app.routes.ts:34-41`: O `docs/architecture.md` (§4 e §6) menciona `driverGuard` na rota `/rides/new`. Como o `plan.md` registrou explicitamente a decisão de usar apenas `authGuard` para exibir o aviso de "sem veículo" na própria página (CA10), sugere-se atualizar a documentação de arquitetura oportunamente para refletir essa decisão.
- `apps/web/src/app/core/services/ride.service.ts:161-183`: Os testes direcionados (`ride.service.spec.ts`, `ride-form.component.spec.ts` e `app.routes.spec.ts`) passaram (3 arquivos, 24 testes). O código respeita a separação de camadas (`RideFormComponent` → `RideService` / `VehicleService`), padrões Angular 20+ (standalone sem `standalone: true`, `inject()`, `NonNullableFormBuilder`, signals, `@for` com `track`, `loadComponent`), glossário em inglês nos modelos/payload e tratamento de `submitting` em `try/finally` sem engolir erros.

## Observações fora do escopo deste diff
- Nenhuma observação fora do escopo identificada.
</Parecer de Código — Tarefa 2>