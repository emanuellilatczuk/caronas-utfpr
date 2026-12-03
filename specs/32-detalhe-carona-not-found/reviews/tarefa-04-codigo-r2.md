<Parecer de Código — Tarefa 4>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
*(Sem apontamentos. Os dois itens aceitos na Rodada 1 em `tarefa-04-decisoes-r1.md` foram devidamente resolvidos.)*

- **Resolução do apontamento 1 (R1):** A lógica de busca, validação de elegibilidade (RN08 — Modo Elas por Elas) e mapeamento de erros (`SessionExpiredError` → `/login`, ausente/inelegível → `/not-found`, falha de rede/500 → `{ status: 'error', rideId }`) foi extraída para a função compartilhada `resolveRideDetail` em `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts:21-48`. Tanto `rideDetailResolver` (`ride-detail.resolver.ts:56-72`) quanto `RideDetailComponent.retry()` (`apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:51-75`) delegam para ela, eliminando a duplicação.
- **Resolução do apontamento 2 (R1):** `RideDetailComponent` passou a usar `linkedSignal(() => this.resolution())` em `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:31`, garantindo o reset automático do estado quando o `input()` `resolution` muda após um `retry()` em reutilização de rota, com cobertura em `ride-detail.component.spec.ts:241-268`.

## Sugestões (não bloqueiam)
- O código está aderente ao `docs/architecture.md`:
  - **Standalone estrito (ID4):** `RideDetailComponent` sem `standalone: true` redundante.
  - **Controle de fluxo e formatação (IDs 6, 8):** `@if` / `@else if` no template e `DatePipe` para data e horário.
  - **Signals e DI (IDs 10–13, 15):** `input()`, `signal()`, `linkedSignal()`, `computed()` e injeção exclusivamente via `inject()`.
  - **Camadas e roteamento (§2.1, §3.2, §4):** acesso a dados exclusivamente via `RideService` e `AuthService` (`core/services/`), sem chamadas HTTP diretas no componente; rota `/rides/:id` em `apps/web/src/app/app.routes.ts:57-65` com `authGuard`, `resolve: { resolution: rideDetailResolver }` e `loadComponent` lazy.
  - **Design tokens (ID5):** uso consistente de classes utilitárias semânticas (`bg-fundo`, `bg-primaria`, `bg-superficie`, `text-texto`, `text-texto-inverso`, `text-texto-suave`, etc.).

## Observações fora do escopo deste diff
- `CI=true npm run lint -w apps/web` passou integralmente (`All files pass linting.`).
- `CI=true npm run test -w apps/web -- --watch=false --include="**/ride-detail.*.spec.ts"` passou com 2 arquivos de teste e 22 testes aprovados (`ride-detail.resolver.spec.ts`: 12 testes; `ride-detail.component.spec.ts`: 10 testes). *(Observação: na primeira tentativa em paralelo com o lint houve timeout do worker do Vitest; na execução isolada em seguida todos os 22 testes passaram sem falhas.)*
</Parecer de Código — Tarefa 4>
