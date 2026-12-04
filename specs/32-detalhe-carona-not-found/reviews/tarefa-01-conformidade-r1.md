<Parecer de Conformidade — Tarefa 1>
**Veredito:** APONTAMENTOS

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA4 — Endereço inválido exibe "Página não encontrada" com link/botão para `/home` | atendido (com ressalva na suíte de rotas: ver Apontamento 1) | `apps/web/src/app/shared/pages/not-found/not-found.component.html:7-20`, `apps/web/src/app/app.routes.ts:112-118`, `apps/web/src/app/shared/pages/not-found/not-found.component.spec.ts:18-61` |
| CA5 — Visitante não autenticado em "Página não encontrada" ao clicar para `/home` é redirecionado para `/login` pelo guard | atendido | `apps/web/src/app/shared/pages/not-found/not-found.component.html:15-20`, `apps/web/src/app/shared/pages/not-found/not-found.component.spec.ts:72-84` |
| Abandono no meio — Navegação de visitante para rota inválida (página pública sem dados internos; `/home` redireciona para `/login`) | atendido | `apps/web/src/app/shared/pages/not-found/not-found.component.ts:1-10`, `apps/web/src/app/app.routes.ts:106-118` |
| CA1, CA2, CA3, CA6, CA7 | fora desta tarefa | — |

## Apontamentos
1. **Teste de integração de rotas (`app.routes.spec.ts`) desatualizado e falhando contra o novo comportamento de CA4** — `apps/web/src/app/app.routes.spec.ts:105-108`
   Critério violado: CA4 ("quando o roteador avalia as rotas, então o sistema exibe a página de 'Página não encontrada'") e requisito de passagem da suíte de testes (`CI=true npm run test -w apps/web -- --watch=false`).
   Evidência: A alteração em `apps/web/src/app/app.routes.ts:112-118` substituiu `redirectTo: 'home'` na rota `**` pelo carregamento de `NotFoundComponent`, mas o teste existente em `apps/web/src/app/app.routes.spec.ts:105-108` (`deve redirecionar rota desconhecida (wildcard) para /home`) ainda espera `expect(router.url).toBe('/home')` para `/rota-inexistente`. Na execução de `CI=true npm run test -w apps/web -- --watch=false`, os 4 testes de `not-found.component.spec.ts` passaram, porém a suíte falhou com código de saída 1 (`app.routes.spec.ts:105` falhou por timeout/comportamento divergente; também houve 4 timeouts de ambiente em `saved-routes.component.spec.ts` e `vehicles.component.spec.ts`).
</Parecer de Conformidade — Tarefa 1>
