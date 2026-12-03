# Plano — Issue #4

## Decisões técnicas

- **Novo service `RideRequestService` (`apps/web/src/app/core/services/ride-request.service.ts`):**
  - Centraliza toda a comunicação REST com `/rest/v1/ride_requests`, `/rest/v1/ride_request_pins` e `/rest/v1/rpc/validate_boarding_pin` via `HttpClient`.
  - Mantém Signals reativos (`passengerRequests`, `driverRequestsByRide`) para alimentar `/rides` e `/rides/:id` sem acoplamento HTTP nos componentes.
  - Calcula `expires_at` na criação da solicitação seguindo as faixas da RN22 (`>48h → 24h`, `12h–48h → 6h`, `2h–12h → 1h`, `<2h → 15min`).
  - Executa expiração preguiçosa (*lazy*) na leitura: solicitações `pending` com `expires_at <= now()` são atualizadas para `expired` e disparam `NotificationService.notifyRequestExpired`.
  - Traduz erros de concorrência/restrição de vagas do Supabase para `"Esta carona não possui mais vagas disponíveis"`.
- **Extensão de `NotificationService` (`apps/web/src/app/core/services/notification.service.ts`):**
  - Adiciona `notifyRequestReceived`, `notifyRequestRejected`, `notifyRequestExpired` e `notifyBookingCancelled`, reutilizando um helper privado único de criação em `/rest/v1/notifications`.
- **Extensão de `RideService` (`apps/web/src/app/core/services/ride.service.ts`):**
  - Adiciona `startRide(rideId)` (`PATCH` para `status: 'in_progress'`) e `completeRide(rideId)` (`PATCH` para `status: 'completed'`), além de signal/computed `inProgressRides` (ou inclusão na seção de caronas ativas do motorista).
- **Modelos (`apps/web/src/app/core/models/ride-request.model.ts`):**
  - Mantém `RideRequest` e adiciona tipos de visão/enriquecimento (`PassengerRideRequest`, `DriverRideRequest`) para os joins REST com `rides`, `users` e `ride_request_pins`.
- **Componentes e rotas afetadas (sem telas novas):**
  - `/home` (`HomeComponent`): botão **"Pedir Carona"** nos cards de resultado (oculto se o usuário for o motorista ou já possuir solicitação `pending`/`accepted`, exibindo o badge do status atual neste último caso), com estado de carregamento por carona e navegação para `/rides` com `queryParams: { tab: 'passenger' }`.
  - `/rides/:id` (`RideDetailComponent`): botão **"Pedir Carona"** quando elegível, ou badge do status atual + link para `/rides?tab=passenger` quando já houver solicitação `pending` ou `accepted`.
  - `/rides` (`MyRidesComponent`): leitura de `queryParams.tab`, listagem completa da aba **"Como passageiro"** e controles de solicitação, validação de PIN, início e finalização nos cards da aba **"Como motorista"**.

## Tarefas

- [x] **Tarefa 1 — Criar `RideRequestService` (solicitação e expiração RN22) e ampliar `NotificationService`**
  - Cobre: CA1 (criação/notificação), CA11
  - Teste primeiro: `notification.service.spec.ts` e `ride-request.service.spec.ts` provando o cálculo de `expires_at` nas 4 faixas da RN22 (`>48h`, `12h–48h`, `2h–12h`, `<2h`), criação de solicitação `pending` com envio de `request_received`, e expiração automática para `expired` com `request_expired` ao carregar solicitações vencidas.
  - Arquivos previstos: `apps/web/src/app/core/models/ride-request.model.ts`, `apps/web/src/app/core/services/notification.service.ts`, `apps/web/src/app/core/services/notification.service.spec.ts`, `apps/web/src/app/core/services/ride-request.service.ts`, `apps/web/src/app/core/services/ride-request.service.spec.ts`

- [x] **Tarefa 2 — Implementar aceite, recusa, cancelamento, validação de PIN e transições da carona nos services**
  - Cobre: CA3, CA4, CA5, CA6, CA7, CA8, CA9, CA10, CA12, CA13
  - Teste primeiro: `ride-request.service.spec.ts` e `ride.service.spec.ts` provando aceite (`accepted`), recusa (`rejected` + `request_rejected`), cancelamento `pending` vs `accepted` (`booking_cancelled`), RPC `validate_boarding_pin` (sucesso e falha), erro de última vaga disputada (`"Esta carona não possui mais vagas disponíveis"`), `startRide` (`in_progress`), `completeRide` (`completed`) e tratamento de falhas de rede/sessão.
  - Arquivos previstos: `apps/web/src/app/core/services/ride-request.service.ts`, `apps/web/src/app/core/services/ride-request.service.spec.ts`, `apps/web/src/app/core/services/ride.service.ts`, `apps/web/src/app/core/services/ride.service.spec.ts`

- [x] **Tarefa 3 — Adicionar ação "Pedir Carona" nos cards de busca da `/home`**
  - Cobre: CA1 (fluxo `/home`), CA12, CA13
  - Teste primeiro: `home.component.spec.ts` provando que clicar em **"Pedir Carona"** solicita a vaga, bloqueia duplo clique durante a requisição, redireciona para `/rides?tab=passenger`, oculta o botão quando o usuário é o motorista ou já possui solicitação `pending`/`accepted` (exibindo o badge do status atual), e exibe mensagem de erro sem navegar em caso de vaga esgotada ou falha de rede.
  - Arquivos previstos: `apps/web/src/app/features/home/pages/home/home.component.ts`, `apps/web/src/app/features/home/pages/home/home.component.html`, `apps/web/src/app/features/home/pages/home/home.component.spec.ts`

- [x] **Tarefa 4 — Adicionar "Pedir Carona" e badge de solicitação ativa em `/rides/:id`**
  - Cobre: CA1 (fluxo `/rides/:id`), CA12, CA13
  - Teste primeiro: `ride-detail.component.spec.ts` provando exibição de **"Pedir Carona"** apenas para carona `open` com vagas, usuário não motorista e sem solicitação ativa; ocultação do botão com exibição do badge de status + link para `/rides?tab=passenger` quando já existir solicitação `pending` ou `accepted`; e redirecionamento/erro ao solicitar.
  - Arquivos previstos: `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.ts`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.html`, `apps/web/src/app/features/rides/pages/ride-detail/ride-detail.component.spec.ts`

- [x] **Tarefa 5 — Implementar aba "Como passageiro" em `/rides` com PIN e cancelamentos**
  - Cobre: CA2, CA9, CA10, CA11, CA13
  - Teste primeiro: `my-rides.component.spec.ts` provando seleção da aba via query param `tab=passenger`, renderização dos estados (`Solicitação Pendente` com cancelamento em 1 clique, `Reserva Confirmada` com os 4 dígitos do PIN e cancelamento mediante confirmação, `Recusada` e `Expirada`) e preservação do estado anterior em falha de rede.
  - Arquivos previstos: `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts`

- [x] **Tarefa 6 — Exibir e gerenciar solicitações pendentes na aba "Como motorista" em `/rides`**
  - Cobre: CA3, CA4, CA12, CA13
  - Teste primeiro: `my-rides.component.spec.ts` provando listagem das solicitações `pending` nos cards do motorista, execução de **"Aceitar"** e **"Recusar"** com loading por ação, exibição de `"Esta carona não possui mais vagas disponíveis"` em disputa simultânea e recarregamento dos dados.
  - Arquivos previstos: `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts`

- [x] **Tarefa 7 — Implementar validação de PIN, "Iniciar Carona" e "Finalizar Carona" na aba "Como motorista"**
  - Cobre: CA5, CA6, CA7, CA8, CA13
  - Teste primeiro: `my-rides.component.spec.ts` provando campo de 4 dígitos + **"Validar PIN"** para passageiros confirmados, exibição de `"PIN inválido. Verifique o código com o passageiro"` em divergência, habilitação de **"Iniciar Carona"** após ao menos 1 embarque validado, transição `open` → `in_progress` mantendo a carona visível no topo da aba **"Como motorista"** (seção **"Em andamento"** ou junto com **"Abertas"**) com botão **"Finalizar Carona"**, e transição `in_progress` → `completed` movendo o card para **"Concluídas"**.
  - Arquivos previstos: `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts`

- [x] **Tarefa 8 — Atualizar status de embarque/andamento e seções de histórico na aba "Como passageiro"**
  - Cobre: CA2, CA5, CA7, CA8, CA10
  - Teste primeiro: `my-rides.component.spec.ts` provando que `accepted` sem `validated_at` e com carona `open` exibe **"Reserva Confirmada"** + botão **"Cancelar Reserva"**; que `accepted` com `validated_at` preenchido ou carona `in_progress` exibe badge **"Em andamento"** e oculta **"Cancelar Reserva"**; que carona `completed` move o card para a seção **"Concluídas"** na aba **"Como passageiro"** (sem botão de cancelar); que solicitações `rejected`/`expired`/`cancelled` aparecem na seção de histórico; e que alternar para a aba **"Como passageiro"** recarrega `loadPassengerRequests()`.
  - Arquivos previstos: `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.ts`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.html`, `apps/web/src/app/features/rides/pages/my-rides/my-rides.component.spec.ts`

## Critérios sem tarefa

-
