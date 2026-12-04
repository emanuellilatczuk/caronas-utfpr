</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 4>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Conteúdo já carregado em tela permanece visível ao perder conexão (`navigator.onLine === false` / evento `offline`) | atendido | [my-rides.component.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts#L97-L143), [ride-detail.component.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts#L142-L175) |
| CA4 — Ao perder rede ou abrir `/rides` e `/rides/:id` já offline, mantém visíveis a listagem em cache, a última carona confirmada/ativa e o Código PIN de Confirmação sem zerar o estado em tela (e sem redirecionar `/rides/:id` para `/not-found` quando offline sem cache) | atendido | [my-rides.component.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts#L97-L143), [ride-detail.resolver.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/rides/resolvers/ride-detail.resolver.ts#L22-L71), [ride-detail.component.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts#L151-L156) |
| Testes da Tarefa 4 (`my-rides.component.spec.ts`, `ride-detail.component.spec.ts`, `ride-detail.resolver.spec.ts`) executados e aprovados (3 arquivos, 73 testes) | atendido | [my-rides.component.spec.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts#L1620-L1731), [ride-detail.component.spec.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts#L247-L317), [ride-detail.resolver.spec.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/rides/resolvers/ride-detail.resolver.spec.ts#L195-L262) |

## Apontamentos

</Parecer de Conformidade — Tarefa 4>