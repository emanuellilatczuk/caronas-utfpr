</Revisor de Código>
<Parecer de Código — Tarefa 6>
**Veredito:** APONTAMENTOS

## Apontamentos (bloqueiam)
1. **Duplicação de regra de detecção de falha de rede e mensagem de erro** — `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts:20,531-544`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts:130-134,203-216` e `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:96-100,113-126`
   Regra violada: Critério de revisão contra duplicação de regra existente no repositório e centralização de infraestrutura em `core/` (`docs/architecture.md` §3.2). O método `isNetworkFailure(error: unknown)` e a mensagem `'Não foi possível concluir a operação por falta de conexão com a internet.'` foram copiados nos 3 componentes deste diff, somando-se a outras 3 cópias já existentes em `login.component.ts`, `register.component.ts` e `home.component.ts`.
   Prejuízo concreto:
   - Qualquer alteração na detecção de falha de rede ou no texto padrão exige manutenção em 6 componentes distintos.
   - A lógica duplicada não trata o `Error` encapsulado pelo `errorInterceptor` (`apps/web/src/app/core/interceptors/error.interceptor.ts:27-29`), que converte `HttpErrorResponse` com `status === 0` em `new Error(NETWORK_ERROR_MESSAGE, { cause: error })`. Quando uma chamada via `HttpClient` falha por rede antes de `navigator.onLine` virar `false`, `error` não tem `status === 0` na raiz (apenas em `error.cause`) e não é `TypeError`, fazendo `isNetworkFailure` retornar `false` em todas as cópias. Centralizar essa verificação em `core/` (ex.: método/helper em `NetworkStatusService` ou utilitário em `core/utils/`) elimina a duplicação e corrige o tratamento em um único ponto.

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts`, `NETWORK_ERROR_MESSAGE` já foi extraído para constante no topo do arquivo, enquanto `ride-detail.component.ts` e `ride-form.component.ts` mantiveram a string literal inline — ao centralizar em `core/`, unificar a constante também.

## Observações fora do escopo deste diff
- `apps/web/src/app/features/auth/pages/login/login.component.ts`, `apps/web/src/app/features/auth/pages/register/register.component.ts` e `apps/web/src/app/features/home/pages/home/home.component.ts` possuem a mesma cópia de `isNetworkFailure(error)` e podem ser migrados para o helper centralizado em issue/tarefa de manutenção.

## Evidências de verificação
- `CI=true npm run test -w apps/web -- --watch=false --include="src/app/features/rides/pages/ride-form/ride-form.component.spec.ts"`: 16 passed (16).
- `CI=true npm run test -w apps/web -- --watch=false --include="src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts"`: 26 passed (26).
- `CI=true npm run test -w apps/web -- --watch=false --include="src/app/features/rides/pages/my-rides/my-rides.component.spec.ts"`: 36 passed (36).
- Padrões do `docs/architecture.md` verificados no diff: uso de `inject()` (ID15), Signals (`isOffline` readonly de `NetworkStatusService`, IDs 10–13), fluxo de controle `@if`/`@else` (IDs 6–7), standalone sem `standalone: true` redundante (ID4), respeito às fronteiras de camadas `features/` → `core/` e `shared/` (§3.2).
</Parecer de Código — Tarefa 6>