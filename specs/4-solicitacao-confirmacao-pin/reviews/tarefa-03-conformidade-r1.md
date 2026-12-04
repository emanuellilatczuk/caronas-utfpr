# Parecer de Conformidade — Tarefa 3 (Rodada 1)

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — Clicar em "Pedir Carona" na `/home` solicita a vaga e redireciona para `/rides?tab=passenger` | atendido | `apps/web/src/app/features/home/pages/home/home.component.ts:119-131`, `apps/web/src/app/features/home/pages/home/home.component.html:385-401`, `apps/web/src/app/features/home/pages/home/home.component.spec.ts:535-552` |
| CA1 — Ocultar "Pedir Carona" quando o usuário é o motorista ou carona não elegível (`open` e com vagas) | atendido | `apps/web/src/app/features/home/pages/home/home.component.ts:99-113`, `apps/web/src/app/features/home/pages/home/home.component.html:384`, `apps/web/src/app/features/home/pages/home/home.component.spec.ts:592-606` |
| CA1 — Ocultar "Pedir Carona" e exibir badge do status atual quando já possui solicitação `pending` ("Solicitação Pendente") ou `accepted` ("Reserva Confirmada") | atendido | `apps/web/src/app/features/home/pages/home/home.component.ts:46-54,103-117`, `apps/web/src/app/features/home/pages/home/home.component.html:377-383`, `apps/web/src/app/features/home/pages/home/home.component.spec.ts:608-631` |
| CA12 — Bloquear operação com mensagem `"Esta carona não possui mais vagas disponíveis"` e recarregar os dados atualizados da carona sem navegar | atendido | `apps/web/src/app/features/home/pages/home/home.component.ts:16,138-146,162-174`, `apps/web/src/app/features/home/pages/home/home.component.html:404-412`, `apps/web/src/app/features/home/pages/home/home.component.spec.ts:633-658` |
| CA13 — Proteção contra duplo clique durante o envio (`disabled` + guard em `requestRide`) | atendido | `apps/web/src/app/features/home/pages/home/home.component.ts:120-125,147-149`, `apps/web/src/app/features/home/pages/home/home.component.html:388-393`, `apps/web/src/app/features/home/pages/home/home.component.spec.ts:554-590` |
| CA13 — Preservar estado anterior na tela e exibir mensagem de erro clara em falha de rede, ou redirecionar para `/login` em caso de sessão expirada | atendido | `apps/web/src/app/features/home/pages/home/home.component.ts:132-144`, `apps/web/src/app/features/home/pages/home/home.component.html:404-412`, `apps/web/src/app/features/home/pages/home/home.component.spec.ts:660-700` |

## Apontamentos
Nenhum.
