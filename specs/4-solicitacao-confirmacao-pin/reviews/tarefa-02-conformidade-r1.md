# Parecer de Conformidade — Tarefa 2 (Rodada 1)

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA3 — Aceite de solicitação pelo motorista (`status: 'accepted'`, sem atualização otimista) | atendido | `apps/web/src/app/core/services/ride-request.service.ts:146-159` e `apps/web/src/app/core/services/ride-request.service.spec.ts:347-395` |
| CA4 — Recusa de solicitação (`status: 'rejected'` + notificação `request_rejected`) | atendido | `apps/web/src/app/core/services/ride-request.service.ts:161-175` e `apps/web/src/app/core/services/ride-request.service.spec.ts:447-490` |
| CA5 — Validação de PIN via RPC `validate_boarding_pin` e registro de `validated_at` quando `true` | atendido | `apps/web/src/app/core/services/ride-request.service.ts:199-221` e `apps/web/src/app/core/services/ride-request.service.spec.ts:638-670` |
| CA6 — PIN divergente retorna `false` e mantém `validated_at` nulo | atendido | `apps/web/src/app/core/services/ride-request.service.ts:212-217` e `apps/web/src/app/core/services/ride-request.service.spec.ts:672-695` |
| CA7 — `startRide` transiciona carona para `in_progress` e expõe `inProgressRides` após confirmação | atendido | `apps/web/src/app/core/services/ride.service.ts:63-65,164-166` e `apps/web/src/app/core/services/ride.service.spec.ts:1074-1109` |
| CA8 — `completeRide` transiciona carona para `completed` e move para `completedRides` após confirmação | atendido | `apps/web/src/app/core/services/ride.service.ts:66-68,168-170` e `apps/web/src/app/core/services/ride.service.spec.ts:1111-1145` |
| CA9 — Cancelamento de solicitação `pending` muda para `cancelled` sem `booking_cancelled` | atendido | `apps/web/src/app/core/services/ride-request.service.ts:177-197` e `apps/web/src/app/core/services/ride-request.service.spec.ts:519-559` |
| CA10 — Cancelamento de reserva `accepted` muda para `cancelled` e envia notificação `booking_cancelled` | atendido | `apps/web/src/app/core/services/ride-request.service.ts:177-197` e `apps/web/src/app/core/services/ride-request.service.spec.ts:561-606` |
| CA12 — Erro de última vaga disputada mapeado para `"Esta carona não possui mais vagas disponíveis"` em solicitação e aceite | atendido | `apps/web/src/app/core/services/ride-request.service.ts:22,302-330` e `apps/web/src/app/core/services/ride-request.service.spec.ts:397-434` |
| CA13 — Falhas de rede/servidor e sessão expirada (HTTP 401 -> `SessionExpiredError`) preservam estado anterior sem atualização otimista | atendido | `apps/web/src/app/core/services/ride-request.service.ts:146-221,302-317`, `apps/web/src/app/core/services/ride.service.ts:186-198` e specs (`ride-request.service.spec.ts:436-444,492-516,608-634,697-711`, `ride.service.spec.ts:1147-1182`) |
| CA1, CA2, CA11 e componentes de UI dos CAs acima | fora desta tarefa | Cobertos nas Tarefas 1, 3 e 4 do plano |

## Apontamentos
*(Sem apontamentos. Escopo restrito aos 4 arquivos previstos no plano, glossário aderente a `docs/architecture.md`, e execução direcionada dos testes dos services aprovada: 58/58 testes passando em `ride-request.service.spec.ts` [21] e `ride.service.spec.ts` [37]. Observação: na suíte completa via `npm run test -w apps/web`, o Vitest encerrou com `SIGTERM` em `auth.validators.spec.ts` durante o encerramento dos workers após os testes passarem, sem relação com as alterações da Tarefa 2.)*
