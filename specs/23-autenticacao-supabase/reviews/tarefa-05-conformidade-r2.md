<Parecer de Conformidade — Tarefa 5>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Cadastro com dados válidos, envio para o Supabase Auth (`name`/`gender`), sessão ativa e redirecionamento para `/home` | atendido | `apps/web/src/app/features/auth/pages/register/register.component.ts:45-61`, `apps/web/src/app/features/auth/pages/register/register.component.spec.ts:102-151` |
| CA2 — Login com credenciais válidas no Supabase Auth e redirecionamento para `/home` | atendido | `apps/web/src/app/features/auth/pages/login/login.component.ts:52-60`, `apps/web/src/app/features/auth/pages/login/login.component.spec.ts:94-132` |
| CA3 — Bloqueio de envio com destaque visual e mensagem de erro específica no campo de e-mail inválido/não institucional no cadastro e no login | atendido | `apps/web/src/app/features/auth/pages/register/register.component.html:85-98`, `apps/web/src/app/features/auth/pages/register/register.component.spec.ts:60-73`, `apps/web/src/app/features/auth/pages/login/login.component.html:59-73`, `apps/web/src/app/features/auth/pages/login/login.component.spec.ts:60-80` |
| CA4 — Bloqueio de envio e mensagem `"A senha deve ter pelo menos 8 caracteres"` para senha curta no cadastro | atendido | `apps/web/src/app/features/auth/pages/register/register.component.ts:26,36`, `apps/web/src/app/features/auth/pages/register/register.component.html:147-149,201`, `apps/web/src/app/features/auth/pages/register/register.component.spec.ts:75-86` |
| CA7 — Fallback `sessionActive === false` no cadastro exibindo mensagem informativa em português e redirecionando para `/login` | atendido | `apps/web/src/app/features/auth/pages/register/register.component.ts:54-60`, `apps/web/src/app/features/auth/pages/register/register.component.html:35-46`, `apps/web/src/app/features/auth/pages/login/login.component.ts:20,23-31`, `apps/web/src/app/features/auth/pages/login/login.component.html:30-41`, `apps/web/src/app/features/auth/pages/register/register.component.spec.ts:153-174`, `apps/web/src/app/features/auth/pages/login/login.component.spec.ts:82-92` |
| CA14 — Tratamento de falha de rede/timeout do Supabase nas telas de autenticação sem travar, exibindo `"Não foi possível conectar ao servidor de autenticação. Tente novamente."` | atendido | `apps/web/src/app/features/auth/pages/register/register.component.ts:62-72`, `apps/web/src/app/features/auth/pages/login/login.component.ts:61-70`, `apps/web/src/app/features/auth/pages/register/register.component.spec.ts:205-237`, `apps/web/src/app/features/auth/pages/login/login.component.spec.ts:156-182` |

> **Verificações executadas:**
> - `CI=true npm run test -w apps/web -- --watch=false --include '**/register.component.spec.ts' --include '**/login.component.spec.ts'`: 2 arquivos, 20 testes passaram (`login.component.spec.ts`: 9; `register.component.spec.ts`: 11).
> - `CI=true npm run lint -w apps/web`: `All files pass linting.`

## Apontamentos
</Parecer de Conformidade — Tarefa 5>
