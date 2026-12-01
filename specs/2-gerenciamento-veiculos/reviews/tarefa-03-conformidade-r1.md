<Parecer de Conformidade — Tarefa 3>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA2 — Acesso a `/profile/vehicles` pelo item `"Cadastrar Veículo"` no menu do Perfil e exibição do título `"Cadastrar Veículo"` | atendido | `apps/web/src/app/app.routes.ts:65-72`, `apps/web/src/app/features/profile/pages/profile-menu/profile-menu.component.html:75-95`, `apps/web/src/app/features/profile/pages/profile-menu/profile-menu.component.spec.ts:138-159`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html:141-143`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:330-348` |
| CA2 — Seção `"Meus Veículos"` exibe lista completa com marca e modelo, cor, placa e vagas disponíveis | atendido | `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.ts:13-41`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html:151-160,214-243`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:350-376` |
| CA2 — Estado vazio com aviso amigável e sem botão de ação adicional quando não há veículos cadastrados | atendido | `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.html:182-213`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:378-394` |
| CA10 — Redirecionamento para `/login` quando a sessão expira durante o acesso a `/profile/vehicles` | atendido | `apps/web/src/app/app.routes.ts:35-36,65-72`, `apps/web/src/app/features/vehicles/pages/vehicles/vehicles.component.spec.ts:413-421` |
| CA10 — Descarte de preenchimento/edição sem rascunho automático ao sair da rota/fechar aba | fora desta tarefa | (coberto pelas tarefas de formulário de cadastro/edição) |
| CA1, CA3, CA4, CA5, CA6, CA7, CA8, CA9 | fora desta tarefa | — |

## Evidências de execução de testes
- `CI=true npm run test -w apps/web -- --watch=false --include="**/profile-menu.component.spec.ts"`: **7 passed (7)** (`profile-menu.component.spec.ts`).
- `CI=true npm run test -w apps/web -- --watch=false --include="**/vehicles.component.spec.ts"`: **5 passed (5)** (`vehicles.component.spec.ts`).

## Apontamentos
_Sem apontamentos._
</Parecer de Conformidade — Tarefa 3>