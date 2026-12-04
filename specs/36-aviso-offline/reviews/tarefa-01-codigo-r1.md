<Parecer de Código — Tarefa 1>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.

### Evidências e Verificação Arquitetural
- **Camada e estrutura (`docs/architecture.md` § 3.2):** `NetworkStatusService` reside em `apps/web/src/app/core/services/network-status.service.ts`, como singleton (`providedIn: 'root'`), sem dependências de `shared/` ou `features/`.
- **Signals como fonte de verdade (`docs/architecture.md` § 2, IDs 10–13):** O estado reativo usa `signal<boolean>` privado (`_isOnline`), exposto como `isOnline = this._isOnline.asReadonly()` e derivado via `computed()` (`isOffline`), compatível com detecção de mudanças Zoneless.
- **Injeção de dependências (`docs/architecture.md` § 2, ID15):** Utiliza `inject(DestroyRef)` em vez de injeção via construtor; o `constructor()` não recebe parâmetros e apenas registra os listeners de `window`.
- **Ciclo de vida e segurança de ambiente:** Os event listeners (`online` e `offline`) são removidos no `destroyRef.onDestroy(...)`, e há proteção para `typeof navigator !== 'undefined'` e `typeof window === 'undefined'`.
- **Glossário (`docs/architecture.md` § 5.1):** Código e símbolos em inglês (`NetworkStatusService`, `isOnline`, `isOffline`) e descrições de testes em português.
- **Testes (`apps/web/src/app/core/services/network-status.service.spec.ts`):** Testam a API pública (`isOnline()`, `isOffline()`) sem acoplamento a detalhes privados de implementação, validando estado inicial, transições `offline`/`online` e limpeza no `onDestroy`.
- **Execução dos testes:** `CI=true npm run test -w apps/web -- --watch=false --include="**/network-status.service.spec.ts"` passou com `5 passed (5)` em `src/app/core/services/network-status.service.spec.ts`.

## Sugestões (não bloqueiam)
- Nenhuma. A implementação está concisa, idiomática para Angular 20+ Zoneless e sem indireções desnecessárias.

## Observações fora do escopo deste diff
- Nenhuma observada.
</Parecer de Código — Tarefa 1>