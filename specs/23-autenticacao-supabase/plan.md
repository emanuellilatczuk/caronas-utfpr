# Plano — Issue #23

## Decisões técnicas

- **Cliente Supabase (`SUPABASE_CLIENT` / `SupabaseService`):** Criar um provedor/serviço dedicado (`apps/web/src/app/core/services/supabase.service.ts`) inicializando `createClient(environment.supabaseUrl, environment.supabaseKey)` para facilitar a injeção e o mock nos testes unitários sem acoplamento direto em `AuthService`.
- **Estado de Autenticação (`AuthService`):**
  - Substituir completamente o `HttpClient` (`http://localhost:3000/users`) e as chaves manuais `passai_token` / `passai_user` em `localStorage` pela API oficial do `@supabase/supabase-js` (`signUp`, `signInWithPassword`, `signOut`, `getSession`, `onAuthStateChange`).
  - Expor signals `currentUser = signal<User | null>(null)`, `accessToken = signal<string | null>(null)` e `isAuthenticated = computed(() => !!this.currentUser())`.
  - Mapear `SupabaseUser` para `User` extraindo `name` e `gender` de `user_metadata` (preservando compatibilidade com `HomeComponent`, `SavedRoutesComponent` e `ProfileMenuComponent`, sem nenhum usuário fixo/mockado no código).
  - Expor `ensureSessionRestored(): Promise<void>` (cacheada em uma única promise de inicialização) para que `authGuard` e `guestGuard` aguardem `getSession()` antes de decidir a navegação no `F5`.
- **Interceptors Funcionais (`app.config.ts`):**
  - `authInterceptor`: anexa `Authorization: Bearer <token>` apenas quando `req.url.startsWith(environment.apiUrl)` e há `accessToken()` ativo, evitando vazar JWT para APIs externas (ex.: ViaCEP).
  - `errorInterceptor`: intercepta respostas `HttpErrorResponse` com status `401` em chamadas à API, chama `authService.logout()` e redireciona para `/login`.
  - Registrar ambos em `app.config.ts` via `provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))`.
- **Contratos de Retorno e Mensagens:**
  - `register(data)` retorna `{ user: User; sessionActive: boolean }`: quando `sessionActive === false`, `RegisterComponent` exibe mensagem informativa em português orientando verificar o e-mail e redireciona para `/login`.
  - Erros traduzidos no `AuthService`: `"E-mail ou senha inválidos"`, `"Este e-mail já está em uso"`, `"Não foi possível conectar ao servidor de autenticação. Tente novamente."`.
- **Dados de semente (`apps/api/db.json`):** Manter `driver-female` e `driver-male` em `db.json` apenas como dados de semente para os motoristas das caronas já cadastradas.

## Tarefas

- [x] **Tarefa 1 — Migrar AuthService para Supabase Auth (cadastro, login, logout e erros)**
  - Cobre: CA1, CA2, CA5, CA6, CA13, CA14
  - Teste primeiro: Reescrever `auth.service.spec.ts` com mock do cliente Supabase (`signUp`, `signInWithPassword`, `signOut`, `getSession`, `onAuthStateChange`) provando: criação de conta com `user_metadata` (`name`, `gender`), login válido populando `currentUser` e `accessToken`, tradução de credenciais inválidas (`"E-mail ou senha inválidos"`), e-mail duplicado (`"Este e-mail já está em uso"`), falha de rede (`"Não foi possível conectar ao servidor de autenticação. Tente novamente."`) e `logout()` chamando `signOut()` e limpando o estado local. Falha antes da substituição do `json-server` pelo Supabase.
  - Arquivos previstos: `apps/web/src/app/core/services/supabase.service.ts`, `apps/web/src/app/core/services/auth.service.ts`, `apps/web/src/app/core/services/auth.service.spec.ts`

- [x] **Tarefa 2 — Garantir restauração assíncrona de sessão e proteção de rotas nos guards**
  - Cobre: CA8, CA9, CA10, CA14
  - Teste primeiro: Em `auth.service.spec.ts`, `auth.guard.spec.ts` e `app.routes.spec.ts`, provar que `ensureSessionRestored()` aguarda `getSession()` (tratando falha de rede sem travar), que `authGuard` aguarda essa resolução antes de liberar `/home`, `/profile`, `/profile/saved-routes` ou redirecionar para `/login`, e que `guestGuard` aguarda antes de liberar `/login` e `/register` ou redirecionar autenticados para `/home`. Falha enquanto os guards forem síncronos.
  - Arquivos previstos: `apps/web/src/app/core/services/auth.service.ts`, `apps/web/src/app/core/services/auth.service.spec.ts`, `apps/web/src/app/core/guards/auth.guard.ts`, `apps/web/src/app/core/guards/auth.guard.spec.ts`, `apps/web/src/app/app.routes.spec.ts`

- [x] **Tarefa 3 — Implementar authInterceptor para envio seletivo do JWT**
  - Cobre: CA11
  - Teste primeiro: Criar `auth.interceptor.spec.ts` usando `HttpTestingController` para provar que requisições destinadas a `environment.apiUrl` recebem `Authorization: Bearer <token>` quando há sessão ativa, enquanto requisições para URLs externas (ex.: `https://viacep.com.br/ws/...`) ou sem token não recebem o cabeçalho `Authorization`. Falha porque o interceptor ainda não existe.
  - Arquivos previstos: `apps/web/src/app/core/interceptors/auth.interceptor.ts`, `apps/web/src/app/core/interceptors/auth.interceptor.spec.ts`

- [x] **Tarefa 4 — Implementar errorInterceptor para HTTP 401 e registrar interceptors no appConfig**
  - Cobre: CA12, CA11
  - Teste primeiro: Criar `error.interceptor.spec.ts` provando que respostas HTTP `401` da API acionam `authService.logout()` e navegam para `/login`, enquanto outros códigos de erro (`404`, `500`) propagam normalmente; validar que `app.config.ts` provê `provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))`. Falha antes da criação e registro do interceptor.
  - Arquivos previstos: `apps/web/src/app/core/interceptors/error.interceptor.ts`, `apps/web/src/app/core/interceptors/error.interceptor.spec.ts`, `apps/web/src/app/app.config.ts`

- [x] **Tarefa 5 — Atualizar RegisterComponent e LoginComponent para fluxos do Supabase**
  - Cobre: CA1, CA2, CA3, CA4, CA7, CA14
  - Teste primeiro: Atualizar `register.component.spec.ts` e `login.component.spec.ts` para provar: bloqueio de e-mail fora de `@alunos.utfpr.edu.br` / `@utfpr.edu.br`, bloqueio de senha com menos de 8 caracteres (`"A senha deve ter pelo menos 8 caracteres"`), redirecionamento para `/home` após login/cadastro com sessão ativa, exibição de erro de rede do Supabase e tratamento do fallback `sessionActive === false` no cadastro (mensagem informativa em português + navegação para `/login`). Falha antes do ajuste do contrato de `register()` e redirecionamento.
  - Arquivos previstos: `apps/web/src/app/features/auth/pages/register/register.component.ts`, `apps/web/src/app/features/auth/pages/register/register.component.html`, `apps/web/src/app/features/auth/pages/register/register.component.spec.ts`, `apps/web/src/app/features/auth/pages/login/login.component.ts`, `apps/web/src/app/features/auth/pages/login/login.component.spec.ts`

- [x] **Tarefa 6 — Validar ausência de usuário fixo/mockado e fluxo de logout integrado**
  - Cobre: CA8, CA10, CA13
  - Teste primeiro: Validar em `profile-menu.component.spec.ts` e nas suítes existentes que o logout aciona `await authService.logout()` e navega para `/login`, e verificar que nenhum componente ou serviço lê usuário fixo/hardcoded nem chaves legadas (`passai_user`/`passai_token`) do `localStorage`, consumindo exclusivamente `authService.currentUser()`.
  - Arquivos previstos: `apps/web/src/app/features/profile/pages/profile-menu/profile-menu.component.ts`, `apps/web/src/app/features/profile/pages/profile-menu/profile-menu.component.spec.ts`

## Critérios sem tarefa

-
