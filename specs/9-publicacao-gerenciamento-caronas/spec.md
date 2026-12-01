---
issue: 9
status: aprovada   
---

# US03 — Publicação e Gerenciamento de Ofertas de Carona

## O problema

Hoje o Motorista autenticado, mesmo com veículo cadastrado, não consegue oferecer assentos à comunidade acadêmica: não há como publicar uma carona, acompanhar as que já ofereceu nem cancelá-las avisando quem seria afetado. Sem oferta publicada, a busca da US04 não tem o que mostrar, e a gratuidade e o Modo Elas por Elas, que são o diferencial do produto, ficam sem um ponto de entrada.

## A história

**Como** Motorista autenticado,
**eu quero** criar, listar, gerenciar solicitações e cancelar ofertas de carona informando origem, destino, pontos de encontro, data, horário, vagas disponíveis e a opção do Modo Elas por Elas,
**para que** eu possa disponibilizar assentos gratuitos para passageiros com rotas compatíveis na comunidade acadêmica.

## Critérios de aceite

- [ ] **CA1 — Dado** que sou um Motorista autenticado com ao menos um veículo cadastrado, **quando** preencho origem, destino e ponto de encontro (texto livre, `trim()`, 3 a 120 caracteres cada), data e hora futuras, vagas (1 a 6) e seleciono um dos meus veículos, **então** a carona é criada com status `open` ("Aberta"), `available_seats = total_seats`, `driver_id` do usuário logado, aparece na tela "Caronas", aba "Como motorista", e passa a ser encontrada pela busca da US04.
- [ ] **CA2 — Dado** que estou no formulário de publicação, **quando** visualizo os campos, **então** não existe nenhum campo de valor, tarifa ou forma de pagamento, e o payload enviado não contém nenhum atributo de preço (RN21).
- [ ] **CA3 — Dado** que sou uma Motorista com gênero `female` cadastrado, **quando** marco "Modo Elas por Elas" e publico, **então** a carona é criada com `women_only = true` (e, pela regra já implementada na US04, só aparece para passageiras). **Dado** que o Motorista tem gênero diferente de `female`, **então** a opção não é exibida e o serviço rejeita a criação se `women_only = true` chegar mesmo assim.
- [ ] **CA4 — Dado** que possuo caronas criadas, **quando** acesso "Caronas" > "Como motorista", **então** elas aparecem agrupadas por status: Abertas (origem, destino, data/hora, ponto de encontro, vagas restantes/total, veículo, selo Elas por Elas e ação "Cancelar Carona"), Concluídas e Canceladas (origem, destino, data/hora e status, sem ações). Caronas abertas com data já passada continuam em Abertas. Sem caronas, aparece um estado vazio com atalho para "Publicar carona".
- [ ] **CA5 — Dado** que possuo caronas concluídas ou canceladas, **quando** acesso o "Histórico de Caronas", **então** o sistema lista só as caronas `completed` ou `cancelled` do Motorista, da mais recente para a mais antiga.
- [ ] **CA6 — Dado** que tenho uma carona aberta sem reservas confirmadas, **quando** aciono "Cancelar Carona" e confirmo, **então** o status muda imediatamente para `cancelled`, a carona vai para Canceladas e deixa de aparecer na busca.
- [ ] **CA7 — Dado** que tenho uma carona aberta com reservas `confirmed`, **quando** aciono "Cancelar Carona", **então** um aviso mostra quantos passageiros serão afetados. Ao confirmar, o status vira `cancelled` e é criada uma notificação in-app para cada passageiro afetado (RN09). Se eu desistir no aviso, nada muda.
- [ ] **CA8 — Dado** que informo data e horário anteriores ou iguais ao momento atual, **quando** tento publicar, **então** o envio é bloqueado com "A data e o horário da carona devem ser futuros" (RN06). A verificação acontece no formulário e de novo no serviço, no instante do envio.
- [ ] **CA9 — Dado** que informo 0 vagas ou mais de 6, **quando** tento publicar, **então** aparece "O número de vagas deve ser de no mínimo 1 e no máximo 6" e o envio é bloqueado (RN07). **Dado** que informo mais vagas do que os assentos (`seats`) do veículo selecionado, **quando** tento publicar, **então** aparece "O número de vagas não pode exceder os assentos do veículo selecionado" e o envio é bloqueado (RN04). As duas verificações acontecem no formulário e de novo no serviço.
- [ ] **CA10 — Dado** que não selecionei um veículo, **quando** tento publicar, **então** o envio é bloqueado com "Selecione um veículo cadastrado". **Dado** que o Motorista não tem nenhum veículo, **então** o formulário não é exibido: no lugar dele, aparece um aviso com atalho para cadastrar veículo (RN04).
- [ ] **CA11 — Dado** que campos obrigatórios estão inválidos, **quando** os toco e perco o foco, **então** cada um mostra a sua mensagem em português, e o botão "Publicar" fica desabilitado enquanto o formulário for inválido.
- [ ] **CA12 — Dado** uma falha de rede ou erro do servidor ao publicar ou cancelar, **quando** a requisição falha, **então** uma mensagem de erro é exibida, os dados do formulário continuam preenchidos, nada é dado como criado/cancelado e o botão volta a ficar habilitado (sem envio duplo enquanto a requisição está pendente).
- [ ] **CA13 — Dado** que a sessão expirou, **quando** tento publicar ou cancelar, **então** o interceptor 401 já existente me leva para o login, e nenhuma carona é criada ou alterada.

## Fora de escopo

- Gerar reservas, aceitar/recusar solicitações, PIN e "Finalizar Carona" (a transição para `completed` fica na US05, #4).
- Editar uma carona já publicada.
- Notificação por push, e-mail ou SMS. Só existe notificação in-app (gravação na coleção `notifications`), e a tela de leitura das notificações não entra aqui.
- Lista fixa de locais, mapa ou geolocalização.
- Qualquer campo financeiro (RN21).
- Migrar caronas para o Supabase.

## Abandono no meio

- **Fechou a aba ou navegou para fora com o formulário pela metade:** nada é persistido e não existe rascunho. Ao voltar, o formulário começa vazio. Isso não vira critério próprio porque não há estado a verificar além de "não criou", que já é coberto pelo CA12.
- **Rede caiu no envio:** CA12.
- **Sessão expirou:** CA13.
- **Desistiu no aviso de cancelamento:** CA7 (nada muda).
- **A data ficou no passado enquanto o formulário estava aberto:** CA8 (revalidação no envio).

## Assume que

| Premissa | Issue que fecha |
| --- | --- |
| Caronas, reservas e notificações vivem no json-server (`apps/api/db.json`), não no Supabase (`// TODO` com o número da Issue de migração, a ser aberta) | Issue de migração para o BaaS (a abrir) |
| Reservas `confirmed` usadas no CA7 existem só como seed no `db.json` e nos testes, porque quem as cria de verdade é a US05 (`// TODO #4`) | #4 |
| O status `completed` aparece só em dados de seed, porque quem faz a transição é a US05 (`// TODO #4`) | #4 |

## Depende de

- #2 (veículos) e #23 (autenticação/sessão), já na `develop`.

## Dúvidas em aberto

| # | Dúvida | Quem responde |
| --- | --- | --- |
