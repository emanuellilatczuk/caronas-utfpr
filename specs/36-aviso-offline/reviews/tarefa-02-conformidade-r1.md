</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 2>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Banner fixo no topo no shell raiz `app.html` com `"Você está offline"`, tokens de design (`docs/design-tokens.md`) e conteúdo visível | atendido | `apps/web/src/app/app.html:1-2`, `apps/web/src/app/app.ts:6`, `apps/web/src/app/shared/components/offline-banner/offline-banner.component.ts:1-12`, `apps/web/src/app/shared/components/offline-banner/offline-banner.component.html:1-10`, `apps/web/src/app/shared/components/offline-banner/offline-banner.component.spec.ts:35-46`, `apps/web/src/app/app.spec.ts:50-71` |
| CA3 — Remoção automática do banner `"Você está offline"` quando a conexão é restabelecida (`online` / `isOffline() === false`) | atendido | `apps/web/src/app/shared/components/offline-banner/offline-banner.component.html:1`, `apps/web/src/app/shared/components/offline-banner/offline-banner.component.spec.ts:48-56`, `apps/web/src/app/app.spec.ts:68-70` |
| CA6 — Exibição imediata do banner `"Você está offline"` desde o carregamento inicial sem rede (`navigator.onLine === false`) | atendido | `apps/web/src/app/app.spec.ts:33-48` |
| CA6 (parte de limpeza de `localStorage` no logout), CA2, CA4, CA5 | fora desta tarefa | — |

## Apontamentos

_Sem apontamentos. Todos os critérios aplicáveis à Tarefa 2 foram atendidos e verificados com `CI=true npm run test -w apps/web -- --watch=false --include="src/app/shared/components/offline-banner/offline-banner.component.spec.ts" --include="src/app/app.spec.ts"` (2 arquivos, 7 testes passando)._
</Parecer de Conformidade — Tarefa 2>