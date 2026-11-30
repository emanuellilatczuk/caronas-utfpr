<Parecer de Conformidade — Tarefa 5>
**Veredito:** APONTAMENTOS

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Cadastro com dados válidos, criação no Supabase Auth (`name`/`gender`), sessão ativa e redirecionamento para `/home` | atendido | `apps/web/src/app/features/auth/pages/register/register.component.ts:54-60`, `apps/web/src/app/features/auth/pages/register/register.component.spec.ts:116-150` |
| CA2 — Login com credenciais válidas no Supabase Auth e redirecionamento para `/home` | atendido | `apps/web/src/app/features/auth/pages/login/login.component.ts:47-48`, `apps/web/src/app/features/auth/pages/login/login.component.spec.ts:80-106` |
| CA3 — Bloqueio de envio com destaque visual e mensagem de erro específica no campo de e-mail inválido/não institucional no cadastro **ou login** | não atendido | `apps/web/src/app/features/auth/pages/login/login.component.html:41-47`, `apps/web/src/app/features/auth/pages/login/login.component.spec.ts:56-66` (cadastro atendido em `register.component.html:85-98` e `register.component.spec.ts:59-72`) |
| CA4 — Bloqueio de envio e mensagem `"A senha deve ter pelo menos 8 caracteres"` para senha curta no cadastro | atendido | `apps/web/src/app/features/auth/pages/register/register.component.ts:26`, `apps/web/src/app/features/auth/pages/register/register.component.html:148`, `apps/web/src/app/features/auth/pages/register/register.component.spec.ts:74-85` |
| CA7 — Fallback `sessionActive === false` no cadastro exibindo mensagem informativa em português e redirecionando para `/login` | atendido | `apps/web/src/app/features/auth/pages/register/register.component.ts:54-59`, `apps/web/src/app/features/auth/pages/register/register.component.html:35-46`, `apps/web/src/app/features/auth/pages/register/register.component.spec.ts:152-171` |
| CA14 — Tratamento de falha de rede/timeout do Supabase nas telas de autenticação sem travar, exibindo `"Não foi possível conectar ao servidor de autenticação. Tente novamente."` | atendido | `apps/web/src/app/features/auth/pages/register/register.component.ts:61-71`, `apps/web/src/app/features/auth/pages/login/login.component.ts:49-58`, `apps/web/src/app/features/auth/pages/register/register.component.spec.ts:202-234`, `apps/web/src/app/features/auth/pages/login/login.component.spec.ts:130-156` |

> **Verificações executadas:**
> - `CI=true npm run test -w apps/web -- --watch=false --include '**/register.component.spec.ts' --include '**/login.component.spec.ts'`: 2 arquivos, 19 testes passaram.
> - `CI=true npm run lint -w apps/web`: `All files pass linting.`

## Apontamentos
1. **Campo de e-mail na tela de login sem destaque visual de erro e sem teste correspondente** — `apps/web/src/app/features/auth/pages/login/login.component.html:41-47` e `apps/web/src/app/features/auth/pages/login/login.component.spec.ts:56-66`
   Critério violado: `specs/23-autenticacao-supabase/spec.md:22` — "CA3 — Dado que estou na tela de cadastro ou login, quando informo um e-mail com formato inválido ou fora dos domínios institucionais `@alunos.utfpr.edu.br` e `@utfpr.edu.br`, então o envio é bloqueado com destaque visual e mensagem de erro específica no campo."
   Evidência: Em `register.component.html:85-86`, o input `#email` recebeu `[class.ring-2]="form.controls.email.touched && form.controls.email.invalid"` e `[class.ring-perigo]="form.controls.email.touched && form.controls.email.invalid"`, e `register.component.spec.ts:66-68` valida `component.form.invalid` e `emailInput.classList.contains('ring-perigo')`. Porém, em `login.component.html:41-47`, o input `#email` não possui classes condicionais de destaque visual de erro quando `touched && invalid`, e `login.component.spec.ts:56-66` verifica apenas `nonUtfprEmail` e `[data-testid="error-email"]`, sem comprovar o destaque visual no input nem o bloqueio do formulário/envio.
</Parecer de Conformidade — Tarefa 5>
