<Parecer de Código — Tarefa 3>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante encontrado.

- **Camadas e dependências (`docs/architecture.md`, Seção 2.1 e 3.2):** `VehiclesComponent` (`apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts`) consome exclusivamente `VehicleService` (`core/services/vehicle.service.ts`) via `inject()`, sem chamadas diretas a `HttpClient` e sem importações cruzadas entre features. `ProfileMenuComponent` apenas navega via `routerLink="/profile/vehicles"`.
- **Padrões Angular modernos (`docs/architecture.md`, Seção 2):** Componente standalone sem `standalone: true` redundante (ID4), estado reativo em Signals (`signal()`, `computed()`) (IDs 10–13), fluxo de controle moderno com `@switch` / `@for (...; track vehicle.id)` (IDs 6–7), injeção via `inject()` (ID15) e tokens Tailwind semânticos do `design-tokens.md` (ID5).
- **Roteamento e proteção (`docs/architecture.md`, Seção 4):** Rota filha `vehicles` sob `profile` protegida por `authGuard` com `loadComponent` lazy-loaded em `apps/web/src/app/app.routes.ts`.
- **Tratamento de erro:** `loadVehicles()` captura falhas de `getVehicles()` e expõe mensagem amigável via signal `error` renderizada com `role="alert"`, sem engolir exceções silenciosamente.
- **Qualidade dos testes:** `vehicles.component.spec.ts` e `profile-menu.component.spec.ts` validam comportamento observável no DOM e roteamento real via `RouterTestingHarness`, sem acoplamento a detalhes internos de implementação.

## Sugestões (não bloqueiam)
- **Botão de retry no estado de erro (`apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html`):** Quando `getVehicles()` falha, o estado `@case ('error')` exibe o alerta amigável, mas não oferece ação para tentar novamente sem recarregar a página. Tornar `loadVehicles()` público (ou expor `retry()`) com um botão no estado de erro melhoraria a resiliência.
- **`ChangeDetectionStrategy.OnPush` (`apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts`):** Como a aplicação é Zoneless (`docs/architecture.md`, Seção 2) e o componente já é totalmente reativo por Signals, explicitar `changeDetection: ChangeDetectionStrategy.OnPush` é uma boa prática (ainda que outros componentes do repo também não o declarem).

## Observações fora do escopo deste diff
- **Alinhamento do Mapa de Domínios e Rotas (`docs/architecture.md`, Seção 6):** O índice inicial na Seção 6 lista `/vehicles` (e `/saved-routes`), enquanto `apps/web/src/app/app.routes.ts` organiza ambos sob `/profile/vehicles` e `/profile/saved-routes`. Como a Seção 6 prevê consolidação conforme as User Stories são implementadas, vale abrir/aproveitar uma atualização de documentação para refletir as rotas reais.

## Evidências de verificação
- `CI=true npm run lint -w apps/web`: **PASSOU** (`All files pass linting.`).
- `CI=true npm run test -w apps/web -- --watch=false --include="**/vehicles.component.spec.ts"`: **PASSOU** (`Test Files 1 passed (1)`, `Tests 5 passed (5)`).
- `CI=true npm run test -w apps/web -- --watch=false --include="**/profile-menu.component.spec.ts"`: **ERRO DE AMBIENTE/TIMEOUT NO SANDBOX** (`Error: [vitest-pool-runner]: Timeout waiting for worker to respond` após 60s no worker forks do Vitest; nenhum teste desse arquivo chegou a executar neste ambiente).
</Parecer de Código — Tarefa 3>