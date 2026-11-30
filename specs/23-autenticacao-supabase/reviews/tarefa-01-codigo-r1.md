</Revisor de Código>
<Parecer de Código — Tarefa 1>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante.

### Resumo da verificação arquitetural e de qualidade
- **Camadas (`docs/architecture.md` §2.1 e §3.2):** `SupabaseService` (`apps/web/src/app/core/services/supabase.service.ts`) e `AuthService` (`apps/web/src/app/core/services/auth.service.ts`) residem em `core/services/`, sem importar nada de `shared/` ou `features/`. A integração com `@supabase/supabase-js` fica encapsulada nos services.
- **Padrões Angular (`docs/architecture.md` §2):** Injeção via `inject(SupabaseService)` (ID15), estado reativo em Signals (`currentUser`, `accessToken`, `isAuthenticated` com `computed()`), e `providedIn: 'root'`.
- **Segredos e ambientes (`docs/architecture.md` §5.3):** `SupabaseService` consome `environment.supabaseUrl` e `environment.supabaseKey` sem chaves hardcoded no código.
- **Testabilidade (`apps/web/src/app/core/services/auth.service.spec.ts`):** Os testes mockam a fronteira `SupabaseService` (`signUp`, `signInWithPassword`, `signOut`, `getSession`, `onAuthStateChange`) e validam apenas o contrato público e Signals do `AuthService`, sem acoplamento a métodos privados.
- **Verificações executadas:**
  - `CI=true npm run lint -w apps/web`: **passou** (`All files pass linting.`).
  - `CI=true npm run test -w apps/web -- --watch=false --include '**/auth.service.spec.ts'`: o bundle de teste compilou sem erros (`Application bundle generation complete`), porém a execução do worker `forks` do Vitest falhou por timeout no sandbox (`[vitest-pool-runner]: Timeout waiting for worker to respond`), não sendo possível observar a execução dos casos de teste neste ambiente.

## Sugestões (não bloqueiam)
- **`apps/web/src/app/core/services/auth.service.ts:42-44` e `70-72`:** Como `if (error) { this.translateAndThrow(error); }` está dentro do bloco `try`, o erro lançado é capturado pelo `catch` e passa novamente por `translateAndThrow`. Usar `if (error) { throw error; }` evitaria a dupla passagem mantendo o mesmo comportamento.
- **`apps/web/src/app/core/services/auth.service.ts:22-24`:** Considerar guardar a `subscription` retornada por `onAuthStateChange` e chamar `unsubscribe()` via `DestroyRef` (`inject(DestroyRef).onDestroy(...)`), útil principalmente em cenários de testes ou HMR.

## Observações fora do escopo deste diff
- Nenhuma observação fora do escopo identificada.
</Parecer de Código — Tarefa 1>
