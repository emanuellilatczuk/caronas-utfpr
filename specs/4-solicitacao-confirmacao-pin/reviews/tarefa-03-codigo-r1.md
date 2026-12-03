# Parecer de Código — Tarefa 3 (Rodada 1)

**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante encontrado.

### Evidências de conformidade arquitetural e verificação
- **Separação de camadas (`docs/architecture.md` §2.1, §3.2):** `HomeComponent` (`apps/web/src/app/features/home/pages/home/home.component.ts`) não realiza chamadas `HttpClient` nem acessa o SDK diretamente; toda a lógica de solicitação passa por `RideRequestService`, `RideService` e `AuthService`, sem importações de outras features.
- **Padrões Angular 20+ (`docs/architecture.md` §2):** Injeção exclusivamente via `inject()` (ID15), estado reativo em Signals (`requestingRideId`, `requestError`, `activeRequestStatusByRideId` com `computed()`), e fluxo de controle moderno `@if` / `@else if` / `@else` em `apps/web/src/app/features/home/pages/home/home.component.html`.
- **Glossário e UI (`docs/architecture.md` §5.1):** Propriedades, tipos e status em inglês (`pending`, `accepted`, `open`), e textos exibidos ao usuário em português (`Pedir Carona`, `Solicitando...`, `Solicitação Pendente`, `Reserva Confirmada`).
- **Testes e Linter:**
  - `CI=true npm run test -w apps/web -- --watch=false`: **30 arquivos de teste, 349 testes passaram** (incluindo os 28 testes de `home.component.spec.ts`, com os 8 novos testes de `Pedir Carona nos cards de busca`).
  - `CI=true npm run lint -w apps/web`: **All files pass linting.**

## Sugestões (não bloqueiam)
- **Evitar comparação por string literal de erro (`apps/web/src/app/features/home/pages/home/home.component.ts:18` e `:138`):** A constante `NO_SEATS_AVAILABLE_MESSAGE = 'Esta carona não possui mais vagas disponíveis'` foi definida localmente em `HomeComponent` e já existe como constante privada em `apps/web/src/app/core/services/ride-request.service.ts:25`. Exportar a constante ou uma classe de erro tipada (ex.: `NoSeatsAvailableError`, seguindo o padrão já adotado com `SessionExpiredError`) a partir do service evitaria acoplamento da tela ao texto exato da mensagem de erro.

## Observações fora do escopo deste diff
- Nenhuma observação fora do escopo identificada nos arquivos avaliados.
