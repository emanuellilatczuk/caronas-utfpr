<Parecer de Código — Tarefa 2>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante encontrado. O código respeita as regras de camada e padrões do `docs/architecture.md` (`inject()` em `RideService`, acesso a dados via `HttpClient` para `${environment.supabaseUrl}/rest/v1`, tipagem sem exposição de `plate` em `RideVehicle`, tratamento explícito de `404`/`401` e propagação de falhas de rede/500, além de extração limpa de `hydrateRides` evitando duplicação com `getRides()`).

Verificações executadas:
- `CI=true npm run lint -w apps/web`: aprovado (`All files pass linting.`).
- `CI=true npm run test -w apps/web -- --watch=false --include=**/ride.service.spec.ts`: aprovado (34/34 testes passando em `ride.service.spec.ts`).

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/core/services/ride.service.spec.ts:1056-1071`, os cenários de erro HTTP 500 e falha de rede (`ProgressEvent`) estão agrupados em um único bloco `it(...)`; separá-los em dois `it(...)` distintos facilita identificar rapidamente qual dos dois falhou em caso de regressão.
- Em `apps/web/src/app/core/services/ride.service.ts:205-243`, `getRideById` trata `404` retornando `null` tanto na consulta de `rides` quanto no `forkJoin` subsequente; caso futuramente seja necessário distinguir "carona não encontrada" de "motorista/veículo não encontrado", convém restringir o `404 -> null` apenas à primeira requisição. No estado atual, como `401` lança `SessionExpiredError` e `500`/rede propagam, o comportamento é consistente com a tarefa.

## Observações fora do escopo deste diff
- Ao rodar a suíte completa (`CI=true npm run test -w apps/web -- --watch=false`), o Vitest encerrou com erro de worker (`Worker exited unexpectedly with signal SIGTERM during stopping state while running test file .../notification.service.spec.ts`), embora os testes unitários impressos até aquele ponto tenham passado. Vale investigar em Issue de manutenção a estabilidade dos workers do Vitest na suíte completa.
</Parecer de Código — Tarefa 2>
