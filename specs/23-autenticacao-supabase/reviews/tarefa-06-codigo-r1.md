<Parecer de Código — Tarefa 6>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento.

## Sugestões (não bloqueiam)
Nenhuma sugestão.

## Observações fora do escopo deste diff
- Durante a execução completa da suíte de testes (`npm run test -w apps/web -- --watch=false`), `saved-route.service.spec.ts` emitiu aviso de múltiplas instâncias de `GoTrueClient` no mesmo contexto de navegador (`Multiple GoTrueClient instances detected in the same browser context`). Caso passe a causar instabilidade entre testes, vale centralizar/isolar o cliente nos testes de serviço em uma tarefa de manutenção.

---

**Evidências verificadas:**
- Diff (`git diff 46edd1a7c0b7aa7f45f532eb6396156b16ca06d6`): alterações restritas a `profile-menu.component.ts` (aguardando `await this.authService.logout()` antes de `await this.router.navigate(['/login'])`) e `profile-menu.component.spec.ts` (inclusão de `ensureSessionRestored` no mock de `AuthService` e teste de comportamento via clique no botão `Sair`).
- Conformidade com `docs/architecture.md`: componente standalone sem `standalone: true` redundante (ID4), uso de `inject()` (ID15), Signals (`computed`, `authService.currentUser`) (ID10–13), delegação integral de autenticação ao `AuthService` em `core/services/` (Seção 2.1).
- Busca por chaves legadas (`passai_user` / `passai_token`) em `apps/web/src`: nenhuma ocorrência encontrada.
- Suíte de testes (`CI=true npm run test -w apps/web -- --watch=false`): 18 arquivos, 167 testes passando (incluindo os 6 de `profile-menu.component.spec.ts`).
- Linter (`CI=true npm run lint -w apps/web`): aprovado sem erros (`All files pass linting.`).
</Parecer de Código — Tarefa 6>
