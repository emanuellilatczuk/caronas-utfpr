# Plano — Issue #32

## Decisões técnicas

- **Rota e Página Não Encontrada (`/not-found` e `**`):**
  - Criar `NotFoundComponent` em `apps/web/src/app/shared/pages/not-found/` como componente standalone público (sem `authGuard`), acessível tanto por rota explícita (`/not-found`) quanto pela rota coringa (`**`), substituindo o redirecionamento atual para `home`.
  - O botão/link de retorno aponta para `/home`; caso um visitante não autenticado clique nele, o `authGuard` já existente redireciona para `/login`.
- **Busca por ID no `RideService`:**
  - Adicionar `getRideById(id: string): Promise<Ride | null>` em `apps/web/src/app/core/services/ride.service.ts`, reutilizando o enriquecimento de `driver` (`RideDriver`: nome, avatar, nota média, gênero) e `vehicle` (`RideVehicle`: marca/modelo e cor, sem placa, preservando a RN11).
  - Retornar `null` quando o registro não for encontrado (ou HTTP 404); lançar `SessionExpiredError` em HTTP 401; propagar erro em falhas de rede ou HTTP 500.
- **Carregamento prévio via Resolver (`rideDetailResolver`):**
  - Criar `rideDetailResolver` (`ResolveFn<RideDetailResolution>`) em `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts`, associado à rota protegida `rides/:id` (com `canActivate: [authGuard]`).
  - `RideDetailResolution` é uma união discriminada: `{ status: 'loaded'; ride: Ride } | { status: 'error'; rideId: string }`.
  - Se `getRideById(id)` retornar `null` ou se `ride.women_only === true` e o usuário autenticado não possuir `gender === 'female'` (RN08), o resolver retorna `RedirectCommand` para `/not-found`.
  - Se `getRideById(id)` lançar `SessionExpiredError`, o resolver retorna `RedirectCommand` para `/login`.
  - Se ocorrer falha de rede ou erro 500, o resolver retorna `{ status: 'error', rideId: id }` para que a tela exiba estado de erro com opção de nova tentativa sem redirecionar para 404.
- **Tela de Detalhes (`RideDetailComponent`):**
  - Criar `RideDetailComponent` em `apps/web/src/app/features/rides/pages/ride-detail/` consumindo os dados resolvidos via `input()` (`withComponentInputBinding()` já habilitado em `app.config.ts`) e gerenciando estado local de recarregamento com Signals (`signal()`, `computed()`).

## Tarefas

- [x] **Tarefa 1 — Criar página de Página não encontrada e rota coringa**
  - Cobre: CA4, CA5
  - Teste primeiro: Teste unitário de `NotFoundComponent` validando a exibição da mensagem de página não encontrada e o link/botão para `/home`, além de teste de roteamento garantindo que endereços inválidos (ex.: `/qualquer-coisa`) renderizam `NotFoundComponent` publicamente e que navegar para `/home` sem sessão redireciona para `/login`.
  - Arquivos previstos: `apps/web/src/app/shared/pages/not-found/not-found.component.ts`, `apps/web/src/app/shared/pages/not-found/not-found.component.html`, `apps/web/src/app/shared/pages/not-found/not-found.component.spec.ts`, `apps/web/src/app/app.routes.ts`

- [ ] **Tarefa 2 — Adicionar busca de carona por ID no RideService**
  - Cobre: CA1, CA3, CA6, CA7
  - Teste primeiro: Testes em `ride.service.spec.ts` provando que `getRideById(id)` retorna `Ride` com `driver` e `vehicle` quando encontrado; retorna `null` quando inexistente ou HTTP 404; lança `SessionExpiredError` em HTTP 401; e propaga erro em falha de rede ou HTTP 500.
  - Arquivos previstos: `apps/web/src/app/core/services/ride.service.ts`, `apps/web/src/app/core/services/ride.service.spec.ts`

- [ ] **Tarefa 3 — Implementar resolver de detalhes da carona com proteção RN08 e fallback de erro**
  - Cobre: CA1, CA2, CA3, CA6, CA7
  - Teste primeiro: Testes em `ride-detail.resolver.spec.ts` provando que `rideDetailResolver` retorna `{ status: 'loaded', ride }` para carona válida; redireciona para `/not-found` quando a carona não existe (`null`) ou quando `women_only: true` e o usuário não é do gênero feminino (RN08); redireciona para `/login` em `SessionExpiredError`; e retorna `{ status: 'error', rideId }` em falha de rede/500.
  - Arquivos previstos: `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts`, `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.spec.ts`, `apps/web/src/app/app.routes.ts`

- [ ] **Tarefa 4 — Criar tela de detalhes da carona com estado de erro recuperável**
  - Cobre: CA1, CA6, CA7
  - Teste primeiro: Testes em `ride-detail.component.spec.ts` provando que `RideDetailComponent` exibe origem, destino, ponto de encontro, data, horário, vagas disponíveis, status, selo do Modo Elas por Elas (quando ativo), veículo (marca/modelo e cor, sem placa), motorista (nome, avatar e nota média, sem telefone/contato) e botão "Voltar"; e que no estado `error` exibe mensagem amigável com botões "Tentar novamente" (recarregando via `RideService.getRideById`) e "Voltar".
  - Arquivos previstos: `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts`, `apps/web/src/app/app.routes.ts`

## Critérios sem tarefa

-
