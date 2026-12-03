---
issue: 4
status: rascunho   # rascunho | aprovada
---

# US05 — Solicitação, Confirmação e Validação de Embarque via PIN

## O problema

Passageiros da comunidade acadêmica da UTFPR que encontram uma carona compatível precisam de um fluxo formal e seguro para solicitar uma vaga, acompanhar a resposta do motorista antes de a solicitação expirar e comprovar presencialmente o embarque sem depender de acordos informais que deixam vagas inconsistentes ou permitem início de viagem sem validação. Do outro lado, motoristas precisam controlar solicitações pendentes sem perder o controle do número de assentos disponíveis, validar cada passageiro no momento do embarque por meio de um código de uso único (PIN de 4 dígitos) e gerenciar o ciclo de vida da viagem até a conclusão.

## A história

**Como** Passageiro autenticado,
**eu quero** solicitar uma vaga em uma carona aberta, acompanhar o aceite do motorista, obter o PIN de confirmação de embarque e validar meu início de viagem,
**para que** eu possa me deslocar com segurança e garantir minha vaga de forma confirmada e rastreável.

## Critérios de aceite

- [ ] **CA1 — Dado** que sou um Passageiro autenticado na tela `/home` (card de resultado de busca) ou na tela `/rides/:id` (carona `open`, com vagas disponíveis, em que não sou o motorista e não possuo solicitação `pending` ou `accepted`), **quando** clico em **"Pedir Carona"**, **então** o sistema cria uma solicitação com status `pending` e prazo de expiração dinâmico conforme a proximidade da partida (RN22: >48h → 24h; 24h–48h → 6h; 12h–24h → *[a definir — ver Dúvidas em aberto]*; <12h → 1h; <2h → 15min), envia notificação `request_received` ao motorista e redireciona para `/rides` com a aba **"Como passageiro"** selecionada. Caso o passageiro acesse `/rides/:id` já possuindo uma solicitação `pending` ou `accepted` para aquela carona, o botão **"Pedir Carona"** fica oculto e é exibido o badge do status atual da solicitação com link/ação para acompanhar em `/rides`.
- [ ] **CA2 — Dado** que sou um Passageiro autenticado na tela `/rides` na aba **"Como passageiro"**, **quando** visualizo minhas solicitações, **então** o sistema exibe cada solicitação conforme seu estado: `pending` com o rótulo **"Solicitação Pendente"** e botão para cancelar em 1 clique; `accepted` com o rótulo **"Reserva Confirmada"**, os **4 dígitos do PIN** em destaque (RN13) e botão para cancelar reserva (mediante confirmação); e `rejected` ou `expired` com os rótulos **"Recusada"** ou **"Expirada"**.
- [ ] **CA3 — Dado** que sou o Motorista da carona na tela `/rides` na aba **"Como motorista"** e possuo solicitações `pending`, **quando** clico em **"Aceitar"** em uma solicitação, **então** a solicitação muda para `accepted`, as vagas disponíveis da carona são decrementadas em 1 (RN12) e um PIN numérico exclusivo de 4 dígitos é gerado para o passageiro (RN13).
- [ ] **CA4 — Dado** que sou o Motorista da carona na tela `/rides` na aba **"Como motorista"** e possuo solicitações `pending`, **quando** clico em **"Recusar"** em uma solicitação, **então** a solicitação muda para `rejected`, as vagas disponíveis permanecem inalteradas e o passageiro recebe uma notificação `request_rejected`.
- [ ] **CA5 — Dado** que sou o Motorista de uma carona `open` com passageiro `accepted` na aba **"Como motorista"** de `/rides`, **quando** informo o PIN de 4 dígitos do passageiro e clico em **"Validar PIN"**, **então** o sistema valida o código via RPC no banco (`validate_boarding_pin`), registra o embarque (`validated_at`), exibe confirmação visual do passageiro embarcado e habilita o botão **"Iniciar Carona"** sem iniciar a viagem automaticamente.
- [ ] **CA6 — Dado** que sou o Motorista na validação presencial de PIN, **quando** digito um PIN divergente do gerado para aquele passageiro, **então** o sistema não registra o embarque, mantém a viagem bloqueada para início (caso não haja outro PIN validado) e exibe a mensagem **"PIN inválido. Verifique o código com o passageiro"**.
- [ ] **CA7 — Dado** que sou o Motorista de uma carona `open` com ao menos um embarque validado via PIN (RN14), **quando** clico em **"Iniciar Carona"**, **então** o status da carona muda para `in_progress` e o botão **"Iniciar Carona"** é substituído por **"Finalizar Carona"**.
- [ ] **CA8 — Dado** que sou o Motorista de uma carona `in_progress`, **quando** clico em **"Finalizar Carona"**, **então** o status da carona muda para `completed` e o card passa a ser exibido na seção **"Concluídas"**.
- [ ] **CA9 — Dado** que sou um Passageiro com solicitação `pending`, **quando** clico no botão de cancelar solicitação (1 clique), **então** a solicitação muda para `cancelled`, liberando-me imediatamente para buscar ou solicitar outra vaga na mesma ou em outra carona.
- [ ] **CA10 — Dado** que sou um Passageiro com reserva `accepted` antes do horário de saída, **quando** aciono o cancelamento da reserva e confirmo a ação, **então** a reserva muda para `cancelled`, a vaga da carona é automaticamente incrementada (+1 vaga, RN15) e o motorista recebe uma notificação `booking_cancelled`.
- [ ] **CA11 — Dado** que uma solicitação `pending` ultrapassou seu `expires_at` sem resposta do motorista (RN22), **quando** as solicitações são carregadas pelo `RideRequestService`, **então** o sistema atualiza a solicitação vencida para `expired` e registra uma notificação `request_expired` para o passageiro.
- [ ] **CA12 — Dado** que visualizo uma carona com apenas 1 vaga restante, **quando** tento solicitar ou o motorista tenta aceitar a vaga após outro usuário já ter confirmado a última vaga no banco, **então** o sistema bloqueia a operação com a mensagem **"Esta carona não possui mais vagas disponíveis"** e recarrega os dados atualizados da carona.
- [ ] **CA13 — Dado** que ocorre falha de rede, timeout ou expiração de sessão durante qualquer ação de solicitação, aceite, recusa, cancelamento, validação de PIN, início ou finalização da carona, **quando** a requisição falha, **então** os botões permanecem protegidos contra duplo clique durante o envio, o estado anterior na tela é preservado e uma mensagem de erro clara é exibida ao usuário (ou ocorre redirecionamento para login em caso de sessão expirada).

## Fora de escopo

- Criação de novas telas ou rotas além das já existentes (`/home`, `/rides`, `/rides/:id`).
- Tela ou formulário de avaliação pós-viagem de 1 a 5 estrelas (pertence à **US07**).
- Campos de ponto de encontro solicitado (`meeting_point_requested`) na solicitação de carona.
- Exibição de dados extras de contato (telefone ou e-mail) entre motorista e passageiro após o aceite.
- Notificações push, por e-mail ou SMS (todas as notificações são apenas in-app).
- Agendador assíncrono em servidor (cron) para expiração de solicitações — no MVP a expiração ocorre no momento da leitura no `RideRequestService`.

## Abandono no meio

- **Desistência antes da resposta do motorista:** Se o passageiro enviar uma solicitação e decidir não aguardar, pode fechá-la a qualquer momento na aba **"Como passageiro"** em `/rides` com 1 clique antes do aceite (CA9), sem precisar esperar expirar.
- **Cancelamento após confirmação:** Se o passageiro desistir depois do aceite, o cancelamento exige confirmação explícita para evitar toques acidentais que devolvam a vaga e notifiquem o motorista indevidamente (CA10).
- **Motorista não responde no prazo ou fecha o app:** O prazo dinâmico (`expires_at`) fica persistido no banco desde a criação da solicitação; mesmo que o motorista não abra o app, a solicitação é marcada como `expired` na leitura seguinte, notificando e desimpedindo o passageiro (CA11).
- **Queda de rede ou duplo clique durante envio/validação:** Os botões entram em estado de carregamento enquanto a requisição está em curso para evitar envio duplicado; se a rede cair ou a sessão expirar, nenhuma mudança otimista permanece aplicada na tela e o usuário recebe feedback explícito para tentar novamente ou autenticar-se (CA13).
- **Recarregamento da página após solicitar ou aceitar:** Como solicitações, PINs e status de carona são persistidos no Supabase e consultados ao abrir `/rides` e `/rides/:id`, fechar a aba ou atualizar a página não perde o estado nem o PIN gerado.

## Assume que

| Premissa | Issue que fecha |
| --- | --- |
| Ao finalizar a carona (`completed`), a interface apenas move o card para "Concluídas" sem exibir o fluxo de avaliação mútua de 1 a 5 estrelas previsto na US05/PRD. | US07 (ainda em `Draft` no `docs/prd.md`; Issue a ser aberta no backlog) |
| A RN11 (dados de contato após aceite mútuo) é atendida no MVP pela confirmação da vaga e exibição do PIN de embarque na aba "Como passageiro", sem exposição de e-mail ou telefone na tela. | Fora do escopo do MVP (sem Issue aberta) |

## Dúvidas em aberto

| # | Dúvida | Quem responde |
| --- | --- | --- |
| 1 | No `docs/prd.md` (RN22, linhas 161 e 267), o prazo pula de `24h–48h` (6h) direto para `<12h` (1h). Qual prazo adotar para a faixa **12h–24h** antes da partida (ex.: `6h`, `3h` ou `2h`)? | Usuário |
