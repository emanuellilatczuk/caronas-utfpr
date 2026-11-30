<Parecer de Código — Tarefa 5>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante encontrado.

### Verificações realizadas
- **Camada de Dados (`docs/architecture.md`, Seção 2.1):** `LoginComponent` e `RegisterComponent` delegam a autenticação exclusivamente ao `AuthService` (`core/services/`), sem chamadas diretas a `HttpClient` ou ao SDK do Supabase.
- **Padrões Angular (`docs/architecture.md`, Seção 2):**
  - Injeção de dependências exclusivamente via `inject()` (ID15), com `ActivatedRoute` removido de ambos os componentes e specs.
  - Estado reativo em Signals (`loading`, `errorMessage`, `infoMessage`, `showPassword`) (ID10) e one-way binding (`{{ infoMessage() }}`, `[class.ring-2]`, `[class.ring-perigo]`) (ID11).
  - Fluxo de controle moderno `@if (infoMessage())` em `login.component.html` e `register.component.html` (ID6).
  - Formulários reativos com `NonNullableFormBuilder` e `ReactiveFormsModule` (ID24).
- **Fluxo de `infoMessage` entre `RegisterComponent` e `LoginComponent`:**
  - `RegisterComponent` redireciona com `this.router.navigate(['/login'], { state: { infoMessage: message } })` quando `!sessionActive`.
  - `LoginComponent.readInitialInfoMessage()` lê com segurança de tipos `this.router.currentNavigation()?.extras.state` com fallback para `history.state` (protegido por `typeof history !== 'undefined'`), e `onSubmit()` limpa `infoMessage` antes de nova tentativa.
- **Segredos/Ambientes e Tratamento de Erros:** Nenhuma URL ou chave hardcoded; falhas de autenticação e rede são capturadas e expostas em `errorMessage`.
- **Testes e Lint (`docs/architecture.md`, Seção 2 / ID33):**
  - `CI=true npm run test -w apps/web -- --watch=false --include '**/register.component.spec.ts' --include '**/login.component.spec.ts'`: **2 arquivos, 20 testes passaram** (`login.component.spec.ts`: 9; `register.component.spec.ts`: 11). `login.component.spec.ts` limpa `history.replaceState(null, '')` no `afterEach` para evitar vazamento entre testes.
  - `CI=true npm run lint -w apps/web`: **All files pass linting.**

## Sugestões (não bloqueiam)
- Nenhuma sugestão adicional para este diff.

## Observações fora do escopo deste diff
- Nenhuma observação fora do escopo identificada.
</Parecer de Código — Tarefa 5>
