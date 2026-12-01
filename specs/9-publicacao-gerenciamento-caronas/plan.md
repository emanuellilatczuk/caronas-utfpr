# Plano — Issue #9

## Decisões técnicas

- **Rotas novas** (`app.routes.ts`, conforme §6 do `architecture.md`):
  - `/rides/new` → `RideFormComponent` (`features/rides/pages/ride-form/`), com `authGuard`. O caso "sem veículo" (CA10) é tratado **na própria página** com aviso e atalho, e não com redirecionamento do `driverGuard`, porque a spec exige o aviso visível.
  - `/rides` → `MyRidesComponent` (`features/rides/pages/my-rides/`), aba "Como motorista" com grupos Abertas / Concluídas / Canceladas. A aba "Como passageiro" fica só como placeholder (US05).
  - `/history` → `RideHistoryComponent` (`features/rides/pages/ride-history/`).
- **`RideService`** (já existe, `core/services/ride.service.ts`) ganha:
  - `createRide(input)`: revalida RN04, RN06, RN07 e RN08 antes do POST e rejeita com a mensagem da spec. Monta `status: 'open'`, `available_seats = total_seats`, `driver_id` da sessão e `created_at`, sem nenhum campo de preço.
  - `myRides` como signal das caronas do Motorista logado, com computeds `openRides`, `completedRides`, `cancelledRides` e `history`.
  - `countAffectedPassengers(rideId)` e `cancelRide(rideId)`: muda para `cancelled` e pede ao `NotificationService` uma notificação por passageiro afetado.
- **`NotificationService`** novo (`core/services/notification.service.ts`), com só `notifyRideCancelled(ride, passengerIds)` → POST em `/notifications` com `type: 'ride_cancelled'`. A central de leitura fica fora de escopo.
- **Modelos:** `core/models/ride-request.model.ts` (só o necessário para ler `ride_requests`) e `core/models/notification.model.ts`.
- **"Reserva confirmada" da spec = `ride_requests.status === 'accepted'`**, pelo mapeamento de status do `architecture.md` §5.1.
- **Validadores** em `core/validators/ride.validators.ts`: `futureDateTime`, `seatsRange(1,6)`, `seatsWithinVehicle` (validador de grupo) e `trimmedLength(3,120)`.
- **json-server (`apps/api/db.json`):** novas coleções `ride_requests` e `notifications`, mais seed de uma carona `completed`, uma `cancelled` e uma `open` com 1 solicitação `accepted`. Cada uma leva `// TODO #4` no código que depende delas. A migração para o BaaS também fica marcada com `// TODO`.
- **Envio:** um signal `submitting` desabilita o botão durante a requisição (CA12). O 401 continua com o `error.interceptor` existente (CA13).

## Tarefas

- [x] **Tarefa 1 — Criar validadores de carona**
  - Cobre: passo técnico para CA8, CA9 e CA11
  - Teste primeiro: `ride.validators.spec.ts` prova data passada/igual → erro, 0 e 7 vagas → erro, vagas > `seats` → erro, texto com só espaços ou com mais de 120 caracteres → erro. Falha porque o arquivo não existe.
  - Arquivos previstos: `core/validators/ride.validators.ts` (+ spec)

- [x] **Tarefa 2 — Publicar carona válida ponta a ponta**
  - Cobre: CA1, CA2
  - Teste primeiro: `ride.service.spec.ts` prova que `createRide` faz POST com `status 'open'`, `available_seats = total_seats` e `driver_id` da sessão, sem campo de preço. `ride-form.component.spec.ts` prova que o formulário válido chama o service e navega para `/rides`, e que não existe input de valor/tarifa/pagamento.
  - Arquivos previstos: `ride.service.ts`, `features/rides/pages/ride-form/*`, `app.routes.ts`

- [x] **Tarefa 3 — Bloquear dados inválidos no formulário e no serviço**
  - Cobre: CA8, CA9, CA10 (veículo não selecionado), CA11
  - Teste primeiro: o componente mostra cada mensagem da spec após o blur e mantém "Publicar" desabilitado. O service rejeita data passada, vagas fora de 1–6, vagas > `seats` e ausência de veículo, mesmo chamado direto.
  - Arquivos previstos: `ride-form.component.*`, `ride.service.ts`

- [x] **Tarefa 4 — Tratar Motorista sem veículo**
  - Cobre: CA10 (sem veículo cadastrado)
  - Teste primeiro: com `VehicleService` retornando lista vazia, o formulário não é renderizado e aparece o aviso com link para `/profile/vehicles`.
  - Arquivos previstos: `ride-form.component.*`

- [x] **Tarefa 5 — Restringir Modo Elas por Elas**
  - Cobre: CA3
  - Teste primeiro: com usuária `female`, o checkbox aparece e o POST sai com `women_only: true`. Com `male`/`other`, o checkbox não existe, e `createRide({women_only:true})` é rejeitado sem POST.
  - Arquivos previstos: `ride-form.component.*`, `ride.service.ts`

- [ ] **Tarefa 6 — Tratar falha de rede e sessão expirada ao publicar**
  - Cobre: CA12 (publicar), CA13
  - Teste primeiro: com erro 500, o formulário mantém os valores, mostra a mensagem e reabilita o botão. Durante a requisição pendente, um segundo clique não gera um segundo POST. Com 401, nenhum sucesso é exibido e o interceptor é acionado.
  - Arquivos previstos: `ride-form.component.*`

- [ ] **Tarefa 7 — Listar minhas caronas por status**
  - Cobre: CA4
  - Teste primeiro: `my-rides.component.spec.ts` prova os grupos Abertas/Concluídas/Canceladas com os campos de cada status (incluindo aberta com data passada em Abertas) e o estado vazio com atalho para `/rides/new`. O teste do service prova que só vêm caronas do `driver_id` logado.
  - Arquivos previstos: `features/rides/pages/my-rides/*`, `ride.service.ts`, `app.routes.ts`, `db.json` (seed)

- [ ] **Tarefa 8 — Exibir histórico de caronas**
  - Cobre: CA5
  - Teste primeiro: `ride-history.component.spec.ts` prova que só aparecem `completed`/`cancelled`, ordenadas da mais recente para a mais antiga.
  - Arquivos previstos: `features/rides/pages/ride-history/*`, `app.routes.ts`

- [ ] **Tarefa 9 — Cancelar carona sem reservas**
  - Cobre: CA6, CA12 (cancelar)
  - Teste primeiro: o service faz PATCH `status: 'cancelled'` e a carona sai de `openRides`. Um teste da busca da US04 prova que a carona cancelada não é retornada. Com erro de rede, o status na tela não muda e aparece a mensagem.
  - Arquivos previstos: `ride.service.ts`, `my-rides.component.*`

- [ ] **Tarefa 10 — Cancelar carona com passageiros e notificar**
  - Cobre: CA7
  - Teste primeiro: com 2 `ride_requests` `accepted`, o diálogo mostra "2 passageiros"; ao confirmar, sai o PATCH `cancelled` e 2 POSTs em `/notifications` (`ride_cancelled`); ao desistir, não sai nenhuma requisição. Falha porque `NotificationService` não existe.
  - Arquivos previstos: `core/services/notification.service.ts` (+ spec), `core/models/notification.model.ts`, `core/models/ride-request.model.ts`, `ride.service.ts`, `my-rides.component.*`, `db.json` (seed)

## Critérios sem tarefa

