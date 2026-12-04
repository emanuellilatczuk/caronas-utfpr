<Parecer de Conformidade — Tarefa 4>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Rota `/rides/:id` busca dados antes de exibir a tela e mostra origem, destino, ponto de encontro, data, horário, vagas disponíveis, status, selo Elas por Elas (quando ativo), veículo (marca/modelo e cor, sem placa), motorista (nome, avatar e nota média, sem contato) e botão "Voltar" | atendido | `apps/web/src/app/app.routes.ts:57-65`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html:4-191`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts:90-139,314-331` |
| CA6 — Falha de rede/HTTP 500 não redireciona para "Página não encontrada" e exibe estado de erro amigável com botões "Tentar novamente" (recarregando via `RideService.getRideById`) e "Voltar" | atendido | `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html:4-21,192-221`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:50-75`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts:141-206` |
| CA7 — Visitante não autenticado ou sessão expirada (HTTP 401) em `/rides/:id` é bloqueado e redirecionado para `/login` | atendido | `apps/web/src/app/app.routes.ts:59`, `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts:44-46`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:59-68`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts:208-223,305-312`, `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.spec.ts:127-143` |
| CA2, CA3, CA4, CA5 | fora desta tarefa | — |

## Apontamentos

*(Sem apontamentos. Os apontamentos aceitos na rodada 1 — extração de `resolveRideDetail` em `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts:19-49` reutilizado em `RideDetailComponent.retry()` e adoção de `linkedSignal(() => this.resolution())` em `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:31` — mantiveram integralmente a conformidade com a spec. Na execução de `CI=true NG_CLI_ANALYTICS=false npm run test -w apps/web -- --watch=false --include="**/ride-detail.*.spec.ts"`, ambos os arquivos passaram: `ride-detail.resolver.spec.ts` com 12 testes e `ride-detail.component.spec.ts` com 10 testes, totalizando 22/22 testes aprovados.)*
</Parecer de Conformidade — Tarefa 4>
