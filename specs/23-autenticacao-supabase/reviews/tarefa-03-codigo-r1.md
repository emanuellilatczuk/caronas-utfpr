<Parecer de Código — Tarefa 3>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante encontrado.

### Verificações realizadas
- **Arquitetura e camadas (`docs/architecture.md`, seção 3.2):** `auth.interceptor.ts` e `auth.interceptor.spec.ts` residem em `apps/web/src/app/core/interceptors/`, e o interceptor importa apenas `@angular/common/http`, `@angular/core`, `environments/environment` e `../services/auth.service`, sem dependências de `shared/` ou `features/`.
- **Padrões Angular e IDs obrigatórios (`docs/architecture.md`, seções 2 e 2.1):** Implementado como interceptor funcional (`HttpInterceptorFn`), usando `inject(AuthService)` (ID15) e leitura reativa do token via Signal `authService.accessToken()` (ID10/ID21).
- **Segredos e URLs (`docs/architecture.md`, seção 5.3):** Nenhuma URL ou chave hardcoded; utiliza `environment.apiUrl`.
- **Qualidade e testes:** Lógica enxuta, preservando cabeçalhos originais via `req.clone({ setHeaders: ... })`. A suíte `apps/web/src/app/core/interceptors/auth.interceptor.spec.ts` testa comportamento via `HttpTestingController` (4/4 testes passando) e `ng lint` passou sem erros.

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/core/interceptors/auth.interceptor.ts:10`, `req.url.startsWith(environment.apiUrl)` assume que nenhum host externo compartilha o mesmo prefixo textual de `environment.apiUrl` (ex.: `http://localhost:3000` vs `http://localhost:30001`). Caso queira endurecer a checagem no futuro, validar delimitador (`req.url === environment.apiUrl || req.url.startsWith(\`${environment.apiUrl}/\`)`) evita esse caso de borda mantendo suporte a path base.

## Observações fora do escopo deste diff
- `apps/web/src/app/app.config.ts` ainda não possui `provideHttpClient(withInterceptors([authInterceptor]))` registrado (previsto em `docs/architecture.md`, seção 2.1), o que deverá ser conectado na tarefa correspondente do plano.
</Parecer de Código — Tarefa 3>
