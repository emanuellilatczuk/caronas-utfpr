<Parecer de Conformidade — Tarefa 4>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA12 — `errorInterceptor` intercepta HTTP `401` da API, encerra sessão (`authService.logout()` / `signOut`) e redireciona para `/login` | atendido | `apps/web/src/app/core/interceptors/error.interceptor.ts:8-27`, `apps/web/src/app/core/interceptors/error.interceptor.spec.ts:43-104` |
| CA11 + registro em `appConfig` — `provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))` provê os interceptors no `app.config.ts` | atendido | `apps/web/src/app/app.config.ts:13`, `apps/web/src/app/core/interceptors/error.interceptor.spec.ts:107-143` |

## Apontamentos

</Parecer de Conformidade — Tarefa 4>
