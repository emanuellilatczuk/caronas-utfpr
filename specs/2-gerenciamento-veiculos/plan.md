# Plano — Issue #2

## Decisões técnicas

- **Modelo e contratos (`core/models/vehicle.model.ts`):**
  - `Vehicle`: `id`, `user_id`, `brand_model`, `color`, `plate` (7 caracteres normalizados em maiúsculas, sem hífen/espaços), `seats` (1 a 6), `created_at`.
  - `CreateVehicleDto` / `UpdateVehicleDto`: DTOs derivados de `Vehicle` omitindo `id`, `user_id` e `created_at`.
  - `VehicleWithLock` (ou flag `hasActiveRides: boolean` na listagem): indica se o veículo possui caronas vinculadas em `rides` com status `'open'` ou `'in_progress'`.
- **Validação e normalização (`core/validators/vehicle.validators.ts`):**
  - `normalizePlate(value: string): string` remove espaços e hífens e aplica `.toUpperCase()`.
  - `plateValidator`: aceita padrão antigo (`^[A-Z]{3}[0-9]{4}$`) e Mercosul (`^[A-Z]{3}[0-9][A-Z][0-9]{2}$`) após normalização, retornando `{ invalidPlate: true }` com mensagem `"Formato de placa inválido"`.
  - `seats`: inteiro entre `1` e `6` (`Validators.min(1)`, `Validators.max(6)`).
- **Serviço (`core/services/vehicle.service.ts`):**
  - Injetado em `root` via `inject(HttpClient)` e `inject(AuthService)`.
  - Persiste na coleção `vehicles` do `json-server` (`environment.apiUrl/vehicles`) e consulta `environment.apiUrl/rides` para verificar caronas ativas (`status === 'open' || status === 'in_progress'`), com `// TODO` indicando migração para o Supabase na Entrega 3.
  - Expõe Signals reativos de estado (`vehicles`, `activeRideVehicleIds`, etc.) ou métodos assíncronos consumidos pela página, mantendo a interface pública desacoplada do `json-server`.
  - Valida unicidade da placa normalizada antes de `POST`/`PATCH` (`"Esta placa já está cadastrada"`) e bloqueia `PATCH`/`DELETE` quando houver carona ativa (`"Não é possível alterar ou remover este veículo pois ele possui caronas agendadas. Cancele as caronas vinculadas antes de prosseguir"`).
- **Roteamento e UI (`features/vehicles/pages/vehicles/`):**
  - Rota filha `/profile/vehicles` em `app.routes.ts` sob `ProfileLayoutComponent` (protegida por `authGuard`), acessada pelo link `"Cadastrar Veículo"` em `profile-menu.component.html`.
  - Tela única com título `"Cadastrar Veículo"`, formulário reativo (`NonNullableFormBuilder`) no topo, seção `"Meus Veículos"` logo abaixo (com estado vazio amigável sem botão extra quando não há veículos), aviso e botões de editar/excluir desabilitados para veículos com carona ativa, e modal de confirmação antes da exclusão permanente.
  - Sem rascunho em `localStorage`: sair da rota descarta alterações não salvas; em falha de API, o formulário preserva os campos preenchidos e exibe mensagem amigável de erro.

## Tarefas

- [x] **Tarefa 1 — Modelar veículo e normalização/validação de placa e vagas**
  - Cobre: CA5, CA7
  - Teste primeiro: `vehicle.validators.spec.ts` prova que `normalizePlate` remove espaços/hífens e converte para maiúsculas, aceita placa antiga (`AAA0000`/`AAA-0000`) e Mercosul (`AAA0A00`), rejeita formatos inválidos, e valida campos obrigatórios e faixa de vagas de 1 a 6 (falha antes da criação dos arquivos).
  - Arquivos previstos: `apps/web/src/app/core/models/vehicle.model.ts`, `apps/web/src/app/core/validators/vehicle.validators.ts`, `apps/web/src/app/core/validators/vehicle.validators.spec.ts`

- [x] **Tarefa 2 — Implementar `VehicleService` com CRUD, unicidade de placa e bloqueio por caronas ativas**
  - Cobre: CA1, CA2, CA3, CA4, CA6, CA8, CA9
  - Teste primeiro: `vehicle.service.spec.ts` prova listagem por `user_id`, criação com placa normalizada, bloqueio de placa duplicada (`"Esta placa já está cadastrada"`), bloqueio de edição/exclusão quando há carona `open` ou `in_progress` vinculada (`"Não é possível alterar ou remover este veículo pois ele possui caronas agendadas. Cancele as caronas vinculadas antes de prosseguir"`), liberação quando só há `completed`/`cancelled`, e propagação de erro HTTP (falha antes de `VehicleService`).
  - Arquivos previstos: `apps/web/src/app/core/services/vehicle.service.ts`, `apps/web/src/app/core/services/vehicle.service.spec.ts`

- [ ] **Tarefa 3 — Configurar rota `/profile/vehicles`, link no menu do Perfil e listagem/estado vazio**
  - Cobre: CA2, CA10
  - Teste primeiro: `profile-menu.component.spec.ts` e `vehicles.component.spec.ts` provam a navegação de `"Cadastrar Veículo"` para `/profile/vehicles`, exibição do título `"Cadastrar Veículo"`, listagem de veículos na seção `"Meus Veículos"` e estado vazio amigável sem botão de ação adicional (falham antes da rota e do componente).
  - Arquivos previstos: `apps/web/src/app/app.routes.ts`, `apps/web/src/app/features/profile/pages/profile-menu/profile-menu.component.html`, `apps/web/src/app/features/profile/pages/profile-menu/profile-menu.component.spec.ts`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts`

- [ ] **Tarefa 4 — Implementar formulário reativo de cadastro com validações e resiliência a erro**
  - Cobre: CA1, CA5, CA6, CA7, CA9, CA10
  - Teste primeiro: `vehicles.component.spec.ts` prova criação com sucesso atualizando a lista, bloqueio de campos obrigatórios/vagas fora de 1–6, erro `"Formato de placa inválido"`, erro `"Esta placa já está cadastrada"`, preservação dos dados do formulário em falha de API e descarte ao destruir o componente sem rascunho.
  - Arquivos previstos: `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts`

- [ ] **Tarefa 5 — Implementar edição de veículo e bloqueio visual por carona ativa**
  - Cobre: CA3, CA8, CA9
  - Teste primeiro: `vehicles.component.spec.ts` prova preenchimento do formulário ao editar veículo livre, atualização refletida na lista (preservando dados em erro de API), e desabilitação dos botões de editar e excluir com aviso explicativo quando o veículo possui carona `open` ou `in_progress`.
  - Arquivos previstos: `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts`

- [ ] **Tarefa 6 — Implementar exclusão de veículo com modal de confirmação**
  - Cobre: CA4, CA8, CA9
  - Teste primeiro: `vehicles.component.spec.ts` prova abertura do modal ao clicar em excluir, manutenção do veículo ao cancelar, remoção permanente ao confirmar e mensagem amigável de erro em falha de API mantendo o veículo na lista.
  - Arquivos previstos: `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts`

## Critérios sem tarefa

- Nenhum (todos os critérios CA1 a CA10 estão cobertos pelas Tarefas 1 a 6).
