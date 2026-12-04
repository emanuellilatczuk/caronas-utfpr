</Revisor de Código>
<Parecer de Código — Tarefa 2>
**Veredito:** APROVADO

## Evidências da verificação
- Diff analisado: `git diff 21d803a44d2543a8edd22ad5a9d8dff2cca53c93` (`app.ts`, `app.html`, `app.spec.ts`, `offline-banner.component.ts`, `offline-banner.component.html`, `offline-banner.component.spec.ts`).
- Testes executados: `CI=true npm run test -w apps/web -- --watch=false --include="src/app/shared/components/offline-banner/offline-banner.component.spec.ts" --include="src/app/app.spec.ts"` → **2 arquivos, 7 testes passaram (0 falhas)**.

## Aderência ao `docs/architecture.md`
- **Standalone estrito (ID4):** `OfflineBannerComponent` e `App` são standalone sem `standalone: true` redundante no decorator.
- **Fluxo de controle moderno (ID6):** `offline-banner.component.html` utiliza `@if (isOffline())`.
- **Signals e Zoneless (IDs 10, 11):** Estado reativo consumido diretamente do signal `isOffline` do `NetworkStatusService`, com `ChangeDetectionStrategy.OnPush`.
- **Injeção de dependências (ID15):** `NetworkStatusService` injetado via `inject()`, sem construtor.
- **Tokens semânticos Tailwind (ID5):** Uso de `bg-perigo`, `text-texto-inverso`, `bg-texto-inverso`, `font-subhead` e `text-body`.
- **Testes:** `offline-banner.component.spec.ts` e `app.spec.ts` usam `await fixture.whenStable()` (compatível com Zoneless), testam comportamento via `[role="status"]`, `aria-live="polite"` e texto visível sem acoplamento a detalhes de CSS, e restauram spies com `vi.restoreAllMocks()`.

## Apontamentos (bloqueiam)
Nenhum.

## Sugestões (não bloqueiam)
- Nenhuma sugestão relevante; o código está enxuto, legível e alinhado aos padrões do repositório.

## Observações fora do escopo deste diff
- `apps/web/src/app/shared/components/offline-banner/offline-banner.component.ts` (assim como `not-found.component.spec.ts`) importa um serviço de `core/services/`, enquanto a redação literal de `docs/architecture.md` §3.2 menciona que `shared/` pode importar tipos de `core/models/`. Para componentes globais de shell que dependem de serviços de infraestrutura (`NetworkStatusService`), o acoplamento não traz prejuízo prático, mas vale manter atenção em revisões futuras do `architecture.md` caso queiram explicitar essa permissão para `core/services/`.
</Parecer de Código — Tarefa 2>