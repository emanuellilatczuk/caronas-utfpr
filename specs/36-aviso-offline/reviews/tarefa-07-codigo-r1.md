<Parecer de Código — Tarefa 7>
**Veredito:** APROVADO

## Resumo da Revisão
O diff analisado (`git diff d9dd0a391bb7e0fd55cb04ec704fee8b874f1ddf`) modifica `saved-routes.component.*` e `vehicles.component.*` para bloquear ações de escrita offline, exibir o aviso `<app-offline-notice />` e tratar falhas de rede preservando os dados do formulário.

### Aderência ao `docs/architecture.md`
- **Camadas e dependências (§2.1, §3.2):** `SavedRoutesComponent` e `VehiclesComponent` (em `features/`) consomem exclusivamente `NetworkStatusService` (`core/services/`) e `OfflineNoticeComponent` (`shared/components/`), sem chamadas HTTP diretas nos componentes.
- **Padrões Angular (§2):**
  - Componentes standalone sem `standalone: true` redundante (ID4).
  - Injeção de dependências via `inject()` (ID15) em ambos os componentes.
  - Estado reativo consumido via signal `readonly isOffline = this.networkStatus.isOffline` (IDs 10–13) e binding declarativo nos templates (`[disabled]`, `[class.hover:bg-primaria-hover]`).
  - Controle de fluxo moderno mantido (`@if`, `@for`) sem sintaxe legada.
- **Tratamento de erros e resiliência:**
  - `onSubmit()` em ambos os componentes e `deleteRoute()` / `startEdit()` / `requestDelete()` / `confirmDelete()` possuem guardas `this.isOffline()`, bloqueando também submissão via Enter.
  - Em `saved-routes.component.html`, a troca de `<a [routerLink]="...">` para `<button type="button" [disabled]="isOffline()" (click)="editRoute(route)">` garante semântica e bloqueio real via atributo `disabled`.
  - Blocos `catch (error)` diferenciam falha de rede via `this.networkStatus.isNetworkFailure(error)` exibindo `OFFLINE_ACTION_ERROR_MESSAGE`, sem engolir erros e encerrando o estado de carregamento (`saving.set(false)`, `submitting`, `deleting`) preservando os campos preenchidos.
- **Qualidade de código e testes:**
  - Reutilização direta de `NetworkStatusService` e `OfflineNoticeComponent` sem abstrações duplicadas ou segredos hardcoded.
  - Testes unitários focados em comportamento observável (estados `disabled`, visibilidade de `[data-testid="offline-notice"]`, bloqueio de chamadas aos services e preservação do formulário em erro de rede).

### Evidências de Testes
- `CI=true npm run test -w apps/web -- --watch=false --include="src/app/features/saved-routes/pages/saved-routes/saved-routes.component.spec.ts"`: **26 passed (26)**.
- `CI=true npm run test -w apps/web -- --watch=false --include="src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts"`: **23 passed (23)**.

## Apontamentos (bloqueiam)
Nenhum.

## Sugestões (não bloqueiam)
- Nenhuma.

## Observações fora do escopo deste diff
- Nenhuma.
</Parecer de Código — Tarefa 7>