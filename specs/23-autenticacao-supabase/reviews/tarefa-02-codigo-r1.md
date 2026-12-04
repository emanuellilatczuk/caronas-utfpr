<Parecer de Código — Tarefa 2>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.

### Evidências verificadas no diff (`git diff 55392cb753d0e8da0b50927183f0845e8e0b10b1`)
- **Separação de camadas (`docs/architecture.md` § 2.1 e § 3.2):** `AuthService` (`apps/web/src/app/core/services/auth.service.ts`) encapsula integralmente o acesso ao SDK do Supabase (`getSession()`), expondo `ensureSessionRestored(): Promise<void>` apoiado em uma única `sessionRestorationPromise` iniciada no construtor. Os guards (`apps/web/src/app/core/guards/auth.guard.ts`) permanecem em `core/guards/` consumindo apenas `AuthService` e `Router`.
- **Padrões Angular modernos (`docs/architecture.md` § 2 e § 4):** `authGuard` e `guestGuard` são guards funcionais (`CanActivateFn`) que utilizam `inject()` (ID15, ID19) e retornam `Promise<boolean | UrlTree>` aguardando `await authService.ensureSessionRestored()` antes de avaliar o signal `isAuthenticated()`.
- **Tratamento de erro e resiliência (`AuthService`):** `restoreInitialSession()` captura falhas de rede em `try/catch` e executa `this.syncSession(null)`, garantindo que `ensureSessionRestored()` sempre resolva sem travar a navegação do `Router` e mantendo o estado reativo (`currentUser`, `accessToken`, `isAuthenticated`) consistente.
- **Testes e Lint (`docs/architecture.md` § 2 — ID33):**
  - `CI=true npm run test -w apps/web -- --watch=false --include '**/auth.service.spec.ts' --include '**/auth.guard.spec.ts' --include '**/app.routes.spec.ts'`: **3 arquivos passaram (36 testes: 13 em `auth.service.spec.ts`, 9 em `auth.guard.spec.ts`, 14 em `app.routes.spec.ts`)**.
  - `CI=true npm run lint -w apps/web`: **All files pass linting.**

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/core/guards/auth.guard.spec.ts` e `apps/web/src/app/app.routes.spec.ts`, o padrão `let resolveRestore!: () => void; const restorePromise = new Promise<void>(...)` se repete em múltiplos casos assíncronos; em futuras manutenções, um pequeno helper local ou `Promise.withResolvers<void>()` pode reduzir o boilerplate dos testes.

## Observações fora do escopo deste diff
- Quando o `driverGuard` (previsto em `docs/architecture.md` § 4 e § 6) for implementado/aplicado em rotas protegidas, garantir que ele execute após o `authGuard` (ou aguarde `ensureSessionRestored()`) para evitar avaliação antes da restauração da sessão no F5.
</Parecer de Código — Tarefa 2>
