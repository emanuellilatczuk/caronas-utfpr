<Parecer de Conformidade — Tarefa 3>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA11 — `authInterceptor` anexa `Authorization: Bearer <token>` exclusivamente em requisições para `environment.apiUrl` quando autenticado | atendido | `apps/web/src/app/core/interceptors/auth.interceptor.ts:6-20` |
| CA11 — Não envia `Authorization` para APIs externas (ex.: ViaCEP) nem quando não há token ativo | atendido | `apps/web/src/app/core/interceptors/auth.interceptor.ts:10`, `apps/web/src/app/core/interceptors/auth.interceptor.spec.ts:48-66` |
| Teste unitário com `HttpTestingController` cobrindo `environment.apiUrl`, URL externa e ausência de token (4/4 passando; lint sem erros) | atendido | `apps/web/src/app/core/interceptors/auth.interceptor.spec.ts:38-83` |

## Apontamentos
</Parecer de Conformidade — Tarefa 3>
