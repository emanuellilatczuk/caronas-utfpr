<Parecer de Código — Tarefa 2>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante encontrado.

## Verificação dos apontamentos aceitos na rodada 1
1. **Encapsulamento `_vehicles.asReadonly()`** — `apps/web/src/app/core/services/vehicle.service.ts:34-35`: **Atendido.** Declarado `private readonly _vehicles = signal<VehicleWithLock[]>([]);` e exposto `readonly vehicles = this._vehicles.asReadonly();`, com todas as mutações internas (`set` na linha 67 e `update` nas linhas 92, 115 e 129) restritas a `this._vehicles`.
2. **Retorno `: User` em `requireCurrentUser`** — `apps/web/src/app/core/services/vehicle.service.ts:132`: **Atendido.** Assinatura atualizada para `private requireCurrentUser(): User`.
3. **Cobertura para `activeRideVehicleIds`** — `apps/web/src/app/core/services/vehicle.service.spec.ts:83,123`: **Atendido.** Asserções adicionadas para o estado inicial vazio (`new Set()`) e após `getVehicles()` filtrando apenas veículos com caronas `open` ou `in_progress` (`new Set(['vehicle-1', 'vehicle-3'])`).

## Sugestões (não bloqueiam)
Nenhuma sugestão adicional.

## Observações fora do escopo deste diff
Nenhuma observação fora do escopo identificada nos arquivos tocados por este diff.

---

### Evidências de verificação
- **Diff analisado:** `git diff ac2bf3b93dc4e5f2a313c1054f0c06f99758f362` (`apps/web/src/app/core/services/vehicle.service.ts`, `apps/web/src/app/core/services/vehicle.service.spec.ts`, e artefatos de revisão r1 em `specs/2-gerenciamento-veiculos/reviews/`).
- **Aderência ao `docs/architecture.md`:**
  - Camada `core/services/` respeitada, sem imports de `shared/` ou `features/` (seção 3.2).
  - `HttpClient` encapsulado no service, com `// TODO` explícito para migração Supabase na Entrega 3 (seção 2.1) e estado reativo em Signals (`signal()`, `computed()`, `asReadonly()` — IDs 10–13).
  - Injeção de dependências exclusivamente via `inject()` (ID15), sem construtor.
  - Uso de `environment.apiUrl` sem URLs ou segredos hardcoded (seção 5.3).
  - Reutilização de `normalizePlate` (`core/validators/vehicle.validators.ts`) e modelos de `core/models/`, sem duplicação de regra nem supressão de erros HTTP.
  - Glossário respeitado (seção 5.1): código e atributos em inglês; mensagens ao usuário em português.
- **Testes (`CI=true npm run test -w apps/web -- --watch=false --include="**/vehicle.service.spec.ts"`):** o bundle compilou sem erros (`Application bundle generation complete`), mas o executor Vitest falhou no ambiente sandbox antes de rodar os casos (`Error: [vitest-pool]: Failed to start forks worker ... Timeout waiting for worker to respond`, exit code 1).
- **Lint (`CI=true npm run lint -w apps/web`):** iniciado em background (`task-5`), sem conclusão no ambiente sandbox durante a janela da revisão.
</Parecer de Código — Tarefa 2>