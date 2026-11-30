</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 1>
**Veredito:** APONTAMENTOS

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Cadastro no Supabase Auth com `name` e `gender` em `user_metadata` e sessão automática | não comprovado em runtime (código e spec aderentes; Vitest falhou por timeout na sandbox) | `apps/web/src/app/core/services/auth.service.ts:36-68`, `apps/web/src/app/core/services/auth.service.spec.ts:129-154` |
| CA2 — Login via `signInWithPassword` populando `currentUser` e `accessToken` | não comprovado em runtime (código e spec aderentes; Vitest falhou por timeout na sandbox) | `apps/web/src/app/core/services/auth.service.ts:70-90`, `apps/web/src/app/core/services/auth.service.spec.ts:199-215` |
| CA5 — Tradução de credenciais inválidas para `"E-mail ou senha inválidos"` | não comprovado em runtime (código e spec aderentes; Vitest falhou por timeout na sandbox) | `apps/web/src/app/core/services/auth.service.ts:81-83,171-173`, `apps/web/src/app/core/services/auth.service.spec.ts:217-227` |
| CA6 — Tradução de e-mail duplicado para `"Este e-mail já está em uso"` | não comprovado em runtime (código e spec aderentes; Vitest falhou por timeout na sandbox) | `apps/web/src/app/core/services/auth.service.ts:175-182`, `apps/web/src/app/core/services/auth.service.spec.ts:173-182` |
| CA13 — `logout()` chamando `signOut()` e limpando estado local | não comprovado em runtime (código e spec aderentes; Vitest falhou por timeout na sandbox) | `apps/web/src/app/core/services/auth.service.ts:92-98`, `apps/web/src/app/core/services/auth.service.spec.ts:242-252` |
| CA14 — Tratamento de falha de rede (`"Não foi possível conectar ao servidor de autenticação. Tente novamente."`) | não comprovado em runtime (código e spec aderentes; Vitest falhou por timeout na sandbox) | `apps/web/src/app/core/services/auth.service.ts:100-107,157-169`, `apps/web/src/app/core/services/auth.service.spec.ts:184-190,229-238` |

## Apontamentos
1. **Suíte `auth.service.spec.ts` não executou na sandbox (impede comprovação em runtime)** — `apps/web/src/app/core/services/auth.service.spec.ts:1-254`
   Critério violado: Critério metodológico ("Teste que não roda não conta como critério atendido") para CA1, CA2, CA5, CA6, CA13 e CA14.
   Evidência: O comando `CI=true npm run test -w apps/web -- --watch=false --include '**/auth.service.spec.ts'` compilou o bundle (`Application bundle generation complete`), mas encerrou com código `1` por erro de infraestrutura da sandbox: `Error: [vitest-pool]: Failed to start forks worker for test files .../auth.service.spec.ts` (`Caused by: Error: [vitest-pool-runner]: Timeout waiting for worker to respond`). A tentativa com `BypassSandbox: true` expirou após 60s aguardando permissão. Além disso, `CI=true npm run lint -w apps/web` não concluiu durante a janela da revisão (`Linting "web"...` em execução há >3m). Na inspeção estática do diff completo (`git diff ae2ec799ec325d5faf94c4efb6a74e99f55365f5`), `SupabaseService`, `AuthService` (incluindo os ajustes da Rodada 2: `if (error) { throw error; }` e `DestroyRef` com `subscription.unsubscribe()`) e `auth.service.spec.ts` estão totalmente aderentes aos requisitos da Tarefa 1 e ao `docs/architecture.md`, sem escopo inflado ou divergência de glossário.
</Parecer de Conformidade — Tarefa 1>
