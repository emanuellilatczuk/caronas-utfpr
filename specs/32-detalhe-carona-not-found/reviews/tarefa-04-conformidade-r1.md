<Parecer de Conformidade — Tarefa 4>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Rota `/rides/:id` busca dados antes de exibir a tela e mostra origem, destino, ponto de encontro, data, horário, vagas disponíveis, status, selo Elas por Elas (quando ativo), veículo (marca/modelo e cor, sem placa), motorista (nome, avatar e nota média, sem contato) e botão "Voltar" | atendido | `apps/web/src/app/app.routes.ts:57-65`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html:4-153`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts:89-138,267-284` |
| CA6 — Falha de rede/HTTP 500 não redireciona para "Página não encontrada" e exibe estado de erro amigável com botões "Tentar novamente" (recarregando via `RideService.getRideById`) e "Voltar" | atendido | `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html:4-21,154-183`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:53-79`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts:140-205` |
| CA7 — Visitante não autenticado ou sessão expirada (HTTP 401) em `/rides/:id` é bloqueado e redirecionado para `/login` | atendido | `apps/web/src/app/app.routes.ts:59`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:69-73`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts:207-222,258-265` |
| CA2, CA3, CA4, CA5 | fora desta tarefa | — |

## Apontamentos

*(Sem apontamentos. Todos os 8 testes de `ride-detail.component.spec.ts` passaram na execução de `CI=true npm run test -w apps/web -- --watch=false`.)*
</Parecer de Conformidade — Tarefa 4>
