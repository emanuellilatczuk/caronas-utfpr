<Parecer de Código — Tarefa 3>
**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum. O diff respeita a arquitetura acordada em `docs/architecture.md`:
- **Camadas e dependências (seções 2.1 e 3.2):** `RideFormComponent` delega a criação ao `RideService` sem acesso HTTP direto; `RideService` em `core/services/` importa apenas `AuthService`, `VehicleService` e modelos de `core/`.
- **Padrões Angular 20+ (seção 2):** Uso de `inject()`, `NonNullableFormBuilder`, `ReactiveFormsModule`, `signal()`, `@if` / `@else if` / `@for` com `track`, e componente standalone sem `standalone: true` redundante.
- **Glossário e segurança (seções 5.1 e 5.3):** Identificadores e chaves de erro em inglês, mensagens ao usuário em português, sem URLs ou segredos hardcoded.
- **Tratamento de erros e testes:** `RideService.createRide` rejeita entradas inválidas antes de disparar `POST` (`httpTesting.expectNone`), `RideFormComponent.onSubmit()` usa `try/finally` sem engolir falhas, e os testes verificam comportamento via contrato público e DOM (`20 passed` em `ride.service.spec.ts` e `ride-form.component.spec.ts`).

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.html`, a mensagem de erro `seatsExceedVehicle` considera `form.controls.total_seats.touched || form.controls.vehicle_id.touched`, enquanto `[attr.aria-invalid]`, `[class.ring-2]` e `[class.ring-perigo]` no input `total_seats` verificam apenas `form.controls.total_seats.touched`. Alinhar essa condição garante consistência visual e de acessibilidade caso o usuário altere apenas o seletor de veículo.
- Em `apps/web/src/app/core/services/ride.service.ts` (linhas 49–72), as validações de data futura, faixa 1–6 e limite de assentos do veículo espelham as regras de `apps/web/src/app/core/validators/ride.validators.ts`. Se futuras tarefas (ex.: edição de carona) reutilizarem essas regras, vale extrair predicados puros compartilhados.

## Observações fora do escopo deste diff
- Nenhuma.
</Parecer de Código — Tarefa 3>