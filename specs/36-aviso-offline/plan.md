# Plano — Issue #36

## Decisões técnicas

- **Detecção global de rede (`NetworkStatusService`):** serviço `providedIn: 'root'` com `isOnline = signal<boolean>(...)` inicializado por `navigator.onLine` e atualizado pelos eventos `online`/`offline` de `window`, além do sinal derivado `isOffline = computed(() => !this.isOnline())`. Falhas pontuais de HTTP (como status `0` quando `navigator.onLine === true`) não alteram esse estado global.
- **Banner global (`OfflineBannerComponent`):** componente montado no shell raiz (`app.html`, acima do `<router-outlet />`), exibindo `"Você está offline"` com `role="status"` e `aria-live="polite"`, alto contraste (tokens `perigo` e `texto-inverso` de `docs/design-tokens.md`) e layout mobile-first (`360px+`).
- **Aviso contextual reutilizável (`OfflineNoticeComponent`):** componente leve compartilhado para exibir a mensagem visível na interface (`"Ação indisponível sem conexão com a internet."`) próxima aos botões `[disabled]` em telas com mutações ou buscas remotas, sem depender de `hover`/`title`.
- **Cache offline de caronas e PIN (`OfflineCacheService` + `ngsw-config.json`):**
  - `localStorage` armazena a última listagem carregada de Minhas Caronas e os detalhes já visitados (incluindo Código PIN de Confirmação e carona confirmada/ativa) com chaves escopadas por `userId`, sendo todas as chaves limpas em `AuthService.logout()`.
  - `apps/web/ngsw-config.json` recebe `dataGroups` com estratégia `freshness` para chamadas de leitura (`GET`) no domínio do Supabase (`https://*.supabase.co/rest/v1/**`).
- **Bloqueio de submissão via teclado (`Enter`):** além do `[disabled]` nos botões, os métodos disparados por `(ngSubmit)` retornam antecipadamente quando `networkStatus.isOffline()` for `true`, impedindo envio ao pressionar `Enter` dentro de um `<input>`.
- **Resiliência em queda durante envio:** helper/tratamento de erro de rede nos fluxos de escrita para garantir que, se a conexão cair entre o clique e a resposta, o estado de *loading* seja encerrado imediatamente, os dados do formulário permaneçam intactos e uma mensagem clara de falta de conexão seja exibida.

## Tarefas

- [x] **Tarefa 1 — Criar `NetworkStatusService` reativo com Signals**
  - Cobre: CA1, CA3, CA6
  - Teste primeiro: `network-status.service.spec.ts` deve falhar antes da implementação ao validar o valor inicial a partir de `navigator.onLine`, a mudança para offline ao disparar o evento `offline` em `window` e o retorno automático para online no evento `online`.
  - Arquivos previstos: `apps/web/src/app/core/services/network-status.service.ts`, `apps/web/src/app/core/services/network-status.service.spec.ts`

- [x] **Tarefa 2 — Criar `OfflineBannerComponent` e integrá-lo ao shell raiz `app.html`**
  - Cobre: CA1, CA3, CA6
  - Teste primeiro: `offline-banner.component.spec.ts` e `app.spec.ts` devem falhar antes da implementação ao exigir a exibição do banner fixo `"Você está offline"` quando `isOffline()` for `true` (inclusive na inicialização offline) e a remoção automática quando voltar a `false`.
  - Arquivos previstos: `apps/web/src/app/shared/components/offline-banner/offline-banner.component.ts`, `apps/web/src/app/shared/components/offline-banner/offline-banner.component.html`, `apps/web/src/app/shared/components/offline-banner/offline-banner.component.spec.ts`, `apps/web/src/app/app.ts`, `apps/web/src/app/app.html`, `apps/web/src/app/app.spec.ts`

- [x] **Tarefa 3 — Implementar cache local (`localStorage`), limpeza no logout e `dataGroups` no `ngsw-config.json`**
  - Cobre: CA4, CA6
  - Teste primeiro: `offline-cache.service.spec.ts`, `ride.service.spec.ts`, `ride-request.service.spec.ts` e `auth.service.spec.ts` devem falhar antes da implementação ao verificar persistência de caronas/PIN no `localStorage`, fallback de leitura quando offline e limpeza completa das chaves no `logout()`.
  - Arquivos previstos: `apps/web/src/app/core/services/offline-cache.service.ts`, `apps/web/src/app/core/services/offline-cache.service.spec.ts`, `apps/web/src/app/core/services/ride.service.ts`, `apps/web/src/app/core/services/ride.service.spec.ts`, `apps/web/src/app/core/services/ride-request.service.ts`, `apps/web/src/app/core/services/ride-request.service.spec.ts`, `apps/web/src/app/core/services/auth.service.ts`, `apps/web/src/app/core/services/auth.service.spec.ts`, `apps/web/ngsw-config.json`

- [x] **Tarefa 4 — Garantir consulta offline em Minhas Caronas (`/rides`) e Detalhe da Carona (`/rides/:id`)**
  - Cobre: CA1, CA4
  - Teste primeiro: `my-rides.component.spec.ts`, `ride-detail.component.spec.ts` e teste do `ride-detail.resolver.ts` devem falhar antes da implementação ao exigir que a listagem em cache, a última carona confirmada e o PIN de embarque continuem visíveis ao perder rede ou abrir a rota já offline.
  - Arquivos previstos: `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts`, `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts`, `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.spec.ts`

- [x] **Tarefa 5 — Bloquear ações offline na autenticação (`/login`, `/register`) e busca da Home (`/home`)**
  - Cobre: CA2, CA3, CA5
  - Teste primeiro: `login.component.spec.ts`, `register.component.spec.ts` e `home.component.spec.ts` devem falhar antes da implementação ao exigir `[disabled]` + explicação visível offline nos botões de Entrar/Cadastrar/Buscar, reabilitação automática ao reconectar e encerramento de *loading* com dados preservados se a rede cair durante o envio.
  - Arquivos previstos: `apps/web/src/app/shared/components/offline-notice/offline-notice.component.ts`, `apps/web/src/app/shared/components/offline-notice/offline-notice.component.spec.ts`, `apps/web/src/app/features/auth/pages/login/login.component.ts`, `apps/web/src/app/features/auth/pages/login/login.component.html`, `apps/web/src/app/features/auth/pages/login/login.component.spec.ts`, `apps/web/src/app/features/auth/pages/register/register.component.ts`, `apps/web/src/app/features/auth/pages/register/register.component.html`, `apps/web/src/app/features/auth/pages/register/register.component.spec.ts`, `apps/web/src/app/features/home/pages/home/home.component.ts`, `apps/web/src/app/features/home/pages/home/home.component.html`, `apps/web/src/app/features/home/pages/home/home.component.spec.ts`

- [x] **Tarefa 6 — Bloquear ações offline na publicação (`/rides/new`) e ações de viagem (`/rides/:id`)**
  - Cobre: CA2, CA3, CA5
  - Teste primeiro: `ride-form.component.spec.ts` e `ride-detail.component.spec.ts` devem falhar antes da implementação ao exigir `[disabled]` + explicação visível offline para publicar carona, solicitar reserva, aceitar/recusar pedidos, validar PIN, iniciar/finalizar/cancelar viagem, reabilitação online e saída de *loading* preservando o formulário em queda durante envio.
  - Arquivos previstos: `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.html`, `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts`

- [x] **Tarefa 7 — Bloquear ações offline em Rotas Salvas (`/profile/saved-routes`) e Veículos (`/profile/vehicles`)**
  - Cobre: CA2, CA3, CA5
  - Teste primeiro: `saved-routes.component.spec.ts` e `vehicles.component.spec.ts` devem falhar antes da implementação ao exigir `[disabled]` + explicação visível offline nos botões de salvar/editar/excluir rotas e cadastrar/editar/remover veículos, reabilitação online e saída de *loading* preservando os campos preenchidos em falha de rede durante envio.
  - Arquivos previstos: `apps/web/src/app/features/saved-routes/pages/saved-routes/saved-routes.component.ts`, `apps/web/src/app/features/saved-routes/pages/saved-routes/saved-routes.component.html`, `apps/web/src/app/features/saved-routes/pages/saved-routes/saved-routes.component.spec.ts`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts`

## Critérios sem tarefa

- Nenhum (todos os critérios CA1–CA6 estão cobertos acima).
