</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 1>
**Veredito:** APONTAMENTOS

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Cadastro no Supabase Auth com `name` e `gender` em `user_metadata` e sessão automática | não comprovado em runtime (código aderente; teste não executou na sandbox) | `apps/web/src/app/core/services/auth.service.ts:29-61`, `apps/web/src/app/core/services/auth.service.spec.ts:119-161` |
| CA2 — Login via `signInWithPassword` populando `currentUser` e `accessToken` | não comprovado em runtime (código aderente; teste não executou na sandbox) | `apps/web/src/app/core/services/auth.service.ts:63-83`, `apps/web/src/app/core/services/auth.service.spec.ts:189-205` |
| CA5 — Tradução de credenciais inválidas para `"E-mail ou senha inválidos"` | não comprovado em runtime (código aderente; teste não executou na sandbox) | `apps/web/src/app/core/services/auth.service.ts:164-166`, `apps/web/src/app/core/services/auth.service.spec.ts:207-217` |
| CA6 — Tradução de e-mail duplicado para `"Este e-mail já está em uso"` | não comprovado em runtime (código aderente; teste não executou na sandbox) | `apps/web/src/app/core/services/auth.service.ts:168-175`, `apps/web/src/app/core/services/auth.service.spec.ts:163-172` |
| CA13 — `logout()` chamando `signOut()` e limpando estado local | não comprovado em runtime (código aderente; teste não executou na sandbox) | `apps/web/src/app/core/services/auth.service.ts:85-91`, `apps/web/src/app/core/services/auth.service.spec.ts:231-243` |
| CA14 — Tratamento de falha de rede (`"Não foi possível conectar ao servidor de autenticação. Tente novamente."`) | não comprovado em runtime (código aderente; teste não executou na sandbox) | `apps/web/src/app/core/services/auth.service.ts:93-100,150-162`, `apps/web/src/app/core/services/auth.service.spec.ts:174-180,219-228` |

## Apontamentos
1. **Suíte de testes `auth.service.spec.ts` não executou na sandbox (impede comprovação dos critérios)** — `apps/web/src/app/core/services/auth.service.spec.ts:1-244`
   Critério violado: Critério metodológico ("Teste que não roda não conta como critério atendido") para CA1, CA2, CA5, CA6, CA13 e CA14.
   Evidência: O comando `CI=true npm run test -w apps/web -- --watch=false --include '**/auth.service.spec.ts'` concluiu o bundle (`Application bundle generation complete`), mas encerrou com código `1` por erro de infraestrutura da sandbox: `Error: [vitest-pool]: Failed to start forks worker for test files .../auth.service.spec.ts` (`Caused by: Error: [vitest-pool-runner]: Timeout waiting for worker to respond`). A tentativa de reexecução com `BypassSandbox: true` expirou aguardando permissão. Já o `CI=true npm run lint -w apps/web` executou e passou (`All files pass linting.`). Na inspeção estática do diff (`git diff ae2ec799ec325d5faf94c4efb6a74e99f55365f5`), `SupabaseService`, `AuthService` e `auth.service.spec.ts` estão aderentes aos requisitos da Tarefa 1 e ao `docs/architecture.md`, sem escopo inflado, restando apenas a execução bem-sucedida dos testes fora da sandbox para comprovação.
</Parecer de Conformidade — Tarefa 1>
