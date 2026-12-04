<Parecer de Conformidade — Tarefa 5>
**Veredito:** APONTAMENTOS

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA3 — Editar veículo livre, normalizar placa e refletir na listagem | não atendido (teste não executado com sucesso) | [vehicles.component.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts#L50-L111), [vehicles.component.spec.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts#L456-L540) |
| CA8 — Desabilitar botões Editar/Excluir e exibir aviso para veículo com carona ativa (`hasActiveRides`) | não atendido (teste não executado com sucesso) | [vehicles.component.html](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html#L299-L327), [vehicles.component.spec.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts#L584-L627) |
| CA9 — Preservar dados do formulário e exibir mensagem amigável em erro de API na edição | não atendido (teste não executado com sucesso) | [vehicles.component.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts#L69-L87), [vehicles.component.spec.ts](file:///home/leonardocp/ProjetosTSI/caronas-utfpr/apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts#L542-L582) |

## Apontamentos
1. **Execução da suíte de testes falhou no ambiente antes de rodar os casos** — `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts`
   Critério violado: Regra de verificação de conformidade (teste que não roda não conta como critério atendido — CA3, CA8, CA9).
   Evidência: Na análise estática do diff (`git diff b4029f3278e488aad647f4b3b7896a964c551f19`), a implementação em `vehicles.component.ts`, `vehicles.component.html` e os casos de teste em `vehicles.component.spec.ts` cobrem os comportamentos previstos para CA3, CA8 (bloqueio visual na listagem) e CA9 (preservação dos dados em erro na edição), sem desvios de escopo. Contudo, ao executar `CI=true npm run test -w apps/web -- --watch=false --include="**/vehicles.component.spec.ts"`, o build concluiu, mas o Vitest falhou ao iniciar o worker (`Error: [vitest-pool]: Failed to start forks worker ... Timeout waiting for worker to respond`, `Test Files no tests`, código de saída `1`). A tentativa de reexecução com `BypassSandbox: true` expirou aguardando aprovação do usuário (60s). Portanto, os critérios não puderam ser comprovados por execução de testes neste ambiente.
</Parecer de Conformidade — Tarefa 5>