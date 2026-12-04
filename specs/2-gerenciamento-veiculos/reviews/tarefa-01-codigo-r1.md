<Parecer de Código — Tarefa 1>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.

## Sugestões (não bloqueiam)
- `apps/web/src/app/core/validators/vehicle.validators.ts:38-43`: em `seatsValidator()`, `Number('   ')` resulta em `0` (retornando `{ invalidSeats: true }` em vez de `null`) e `Number(true)` resulta em `1`. Caso o controle possa receber strings com espaços em branco, tratar `typeof value === 'string' && value.trim() === ''` como vazio (igual ao `plateValidator`) deixa o comportamento mais consistente.

## Observações fora do escopo deste diff
- `apps/web/src/app/core/models/ride.model.ts:13-17` define `RideVehicle` (`id`, `brand_model`, `color`) de forma independente; futuramente pode ser avaliado derivá-lo com `Pick<Vehicle, 'id' | 'brand_model' | 'color'>` para manter um único ponto de definição dos atributos de veículo.

## Evidências
- **Arquitetura (`docs/architecture.md`):**
  - Camadas (Seção 3.2): `vehicle.model.ts` em `core/models/` e `vehicle.validators.ts` / `vehicle.validators.spec.ts` em `core/validators/`, sem dependências de `shared/` ou `features/`.
  - Glossário e Schema (Seções 5.1 e 5.2): `Vehicle` espelha exatamente os campos em inglês da tabela `vehicles` (`id`, `user_id`, `brand_model`, `color`, `plate`, `seats`, `created_at`).
  - Sem segredos hardcoded, sem duplicação de regras no repositório e testes focados no comportamento público dos validadores.
- **Testes (`CI=true npm run test -w apps/web -- --watch=false --include="**/vehicle.validators.spec.ts"`):** 1 arquivo, 10 testes executados, 10 aprovados.
- **Lint (`CI=true npm run lint -w apps/web`):** `All files pass linting.`
</Parecer de Código — Tarefa 1>