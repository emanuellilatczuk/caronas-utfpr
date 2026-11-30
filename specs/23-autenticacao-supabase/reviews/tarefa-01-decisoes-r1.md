# Decisões — Tarefa 1, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Suíte de testes `auth.service.spec.ts` não executou na sandbox (`vitest-pool-runner` timeout) | conformidade | recusado | A falha ocorreu exclusivamente por limitação de timeout do worker `forks` do Vitest dentro da sandbox, mas a suíte foi executada com sucesso logo em seguida (`10 passed (10)`) e a inspeção estática confirmou aderência total de `SupabaseService`, `AuthService` e `auth.service.spec.ts` aos critérios da tarefa. |
| 2 | Evitar dupla passagem por `translateAndThrow` usando `if (error) { throw error; }` em `register` e `login` (sugestão promovida) | código | aceito | — |
| 3 | Guardar a `subscription` de `onAuthStateChange` e chamar `unsubscribe()` via `DestroyRef` (sugestão promovida) | código | aceito | — |
