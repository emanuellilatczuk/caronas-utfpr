<Parecer de Código — Tarefa 2>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante encontrado.

## Sugestões (não bloqueiam)
- **Encapsulamento do signal público `vehicles`** — `apps/web/src/app/core/services/vehicle.service.ts:33`: declarar `private readonly _vehicles = signal<VehicleWithLock[]>([]);` e expor `readonly vehicles = this._vehicles.asReadonly();` evita que consumidores externos chamem `.set()` ou `.update()` diretamente no estado interno do serviço.
- **Tipagem explícita de retorno em `requireCurrentUser`** — `apps/web/src/app/core/services/vehicle.service.ts:130`: adicionar `: User` ao método privado torna o contrato explícito e facilita leitura futura.
- **Cobertura para `activeRideVehicleIds`** — `apps/web/src/app/core/services/vehicle.service.spec.ts`: o `computed` `activeRideVehicleIds` é exposto publicamente em `VehicleService`, mas não possui asserção dedicada nos testes.

## Observações fora do escopo deste diff
Nenhuma observação fora do escopo identificada nos arquivos tocados por este diff.

---

### Evidências de verificação
- **Diff analisado:** `git diff ac2bf3b93dc4e5f2a313c1054f0c06f99758f362` (`apps/web/src/app/core/services/vehicle.service.ts` e `apps/web/src/app/core/services/vehicle.service.spec.ts`).
- **Aderência ao `docs/architecture.md`:**
  - Camada `core/services/` respeitada, sem imports de `shared/` ou `features/` (seção 3.2).
  - Isolamento da camada de dados (seção 2.1): `HttpClient` encapsulado no service, com `TODO` explícito para migração Supabase na E3 e estado reativo via `signal()` / `computed()` (IDs 10–13).
  - Injeção de dependências exclusivamente via `inject()` (ID15), sem construtor.
  - `environment.apiUrl` utilizado sem URLs ou segredos hardcoded (seção 5.3).
  - Reutilização de `normalizePlate` (`core/validators/vehicle.validators.ts`) e modelos (`core/models/vehicle.model.ts`, `core/models/ride.model.ts`), sem duplicação de regra.
  - Glossário respeitado (seção 5.1): código e entidades em inglês; mensagens ao usuário em português.
- **Testes:** `CI=true npm run test -w apps/web -- --watch=false --include="**/vehicle.service.spec.ts"` — `1 passed (12 tests)` (`src/app/core/services/vehicle.service.spec.ts`).
- **Lint:** `CI=true npm run lint -w apps/web` — `All files pass linting.` (exit code 0).
</Parecer de Código — Tarefa 2>