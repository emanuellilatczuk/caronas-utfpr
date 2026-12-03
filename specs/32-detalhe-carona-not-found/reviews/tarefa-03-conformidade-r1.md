<Parecer de Conformidade — Tarefa 3>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Buscar dados da carona antes de exibir a tela e retornar carona compatível (incl. `women_only: true` para usuária `female`) | atendido (parte do resolver; tela e registro de rota na Tarefa 4) | `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts:17-37`, `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.spec.ts:93-115` |
| CA2 — Redirecionar para `/not-found` quando `women_only: true` e usuário não possui gênero feminino (RN08), sem expor dados | atendido | `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts:33-35`, `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.spec.ts:117-141` |
| CA3 — Redirecionar para `/not-found` quando a carona não existe (`null`) ou `id` ausente | atendido (parte do resolver; retorno para `/home` na tela NotFound) | `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts:22-31`, `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.spec.ts:143-163` |
| CA4 — Rota curinga inválida exibindo "Página não encontrada" | fora desta tarefa | — |
| CA5 — Visitante em "Página não encontrada" redirecionado para `/login` ao voltar para `/home` | fora desta tarefa | — |
| CA6 — Não redirecionar para `/not-found` em falha de rede/500 e retornar estado recuperável `{ status: 'error', rideId }` | atendido (parte do resolver; UI de erro com botões na Tarefa 4) | `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts:38-44`, `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.spec.ts:176-184` |
| CA7 — Redirecionar para `/login` quando ocorre `SessionExpiredError` (HTTP 401) | atendido (parte do resolver; `authGuard` na rota na Tarefa 4) | `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts:39-41`, `apps/web/src/app/features/rides/resolvers/ride-detail.resolver.spec.ts:165-174` |

## Apontamentos

_(Nenhum apontamento. Escopo estritamente aderente à Tarefa 3, glossário alinhado ao `docs/architecture.md`, e os 8 testes de `ride-detail.resolver.spec.ts` passaram.)_
</Parecer de Conformidade — Tarefa 3>
