<Parecer de Código — Tarefa 4>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante.

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/core/interceptors/error.interceptor.ts:19`, caso `authService.logout()` venha a rejeitar em algum cenário inesperado, `.finally(...)` ainda propaga a rejeição como *unhandled promise rejection* mesmo com `void`. Se `logout()` não garantir supressão de erro internamente, encadear `.catch(() => undefined)` antes ou depois do `.finally(...)` evita ruído no console.

## Observações fora do escopo deste diff
- `docs/architecture.md` (§2.1, ID23) descreve o `errorInterceptor` também capturando 403, 404 e 500 para padronizar notificações ao usuário; a Tarefa 4 escopou intencionalmente apenas o 401 (CA12) com propagação dos demais códigos, ficando a padronização global de notificações HTTP para evolução futura se necessário.

---

### Evidências verificadas
- **Arquitetura e camadas (`docs/architecture.md`):**
  - `apps/web/src/app/core/interceptors/error.interceptor.ts` implementa `HttpInterceptorFn` funcional (§2.1 ID23), localizado em `core/interceptors/` (§3.2), usando `inject()` para `AuthService` e `Router` (§2 ID15), sem importar `shared/` ou `features/` (§3.2), utilizando `environment.apiUrl` (§5.3) e propagando o erro com `throwError(() => error)`.
  - `apps/web/src/app/app.config.ts` registra `provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))` (§2.1 ID23).
- **Testes:** `CI=true npm run test -w apps/web -- --watch=false --include '**/error.interceptor.spec.ts' --include '**/auth.interceptor.spec.ts'` (executado fora do sandbox devido a timeout de worker fork no sandbox) — **2 arquivos, 8 testes passaram** (`auth.interceptor.spec.ts`: 4; `error.interceptor.spec.ts`: 4).
- **Lint:** `CI=true npm run lint -w apps/web` — **All files pass linting.**
</Parecer de Código — Tarefa 4>
