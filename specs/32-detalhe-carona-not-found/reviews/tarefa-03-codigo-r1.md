<Parecer de Código — Tarefa 3>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante.

O código entregue em `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts` e `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.spec.ts` respeita integralmente o `docs/architecture.md`:
- **Camadas (§3.2):** O resolver reside em `features/rides/resolvers/` e importa apenas de `core/models/` e `core/services/`, sem chamadas diretas a `HttpClient` ou SDK do Supabase (§2.1) e sem acoplamento com outras features.
- **Padrões Angular (§2, §4):** Utiliza `ResolveFn` funcional, `RedirectCommand`, e injeção de dependências exclusivamente via `inject()` (ID15).
- **Segurança e Tratamento de Erros (RN08 / §5.4):** Trata falha de perfil na regra RN08 de forma *fail-closed* (`authService.currentUser()?.gender !== 'female'`), redireciona `SessionExpiredError` para `/login` e expõe estado explícito `{ status: 'error', rideId }` em falhas de rede/500 sem engolir erros silenciosamente.
- **Testes e Lint:** Todos os 8 testes de `ride-detail.resolver.spec.ts` passaram e `CI=true npm run lint -w apps/web` passou sem erros (`All files pass linting.`).

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.spec.ts`, considerar adicionar um caso de teste explícito para `women_only: true` com `currentUser()` igual a `null` para documentar o comportamento *fail-closed* da verificação `authService.currentUser()?.gender !== 'female'`.

## Observações fora do escopo deste diff
- Durante a execução completa de `CI=true npm run test -w apps/web -- --watch=false`, os 8 testes de `ride-detail.resolver.spec.ts` passaram, mas o teste pré-existente `deve exibir NotFoundComponent para rota desconhecida (wildcard) sem redirecionar para /home` em `apps/web/src/app/app.routes.spec.ts` falhou por timeout (`5199ms`), e o Vitest encerrou com `Error: Worker exited unexpectedly with signal SIGTERM` em `app.spec.ts`. Nenhum desses arquivos foi tocado por este diff; recomenda-se investigar a estabilidade/timeout de `app.routes.spec.ts` em uma Issue de manutenção.
</Parecer de Código — Tarefa 3>
