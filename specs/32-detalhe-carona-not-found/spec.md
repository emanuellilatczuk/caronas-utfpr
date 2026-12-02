---
issue: 32
status: rascunho   # rascunho | aprovada
---

# US09 — Detalhe de Carona e Página Não Encontrada

## O problema

Usuários autenticados que navegam para os detalhes de uma carona específica (seja a partir de suas caronas oferecidas, histórico ou links diretos) precisam visualizar todas as informações essenciais da viagem de forma clara e segura antes de tomar qualquer decisão. Além disso, acessos a identificadores de caronas inexistentes ou endereços inválidos na aplicação atualmente redirecionam silenciosamente para a tela inicial, sem informar que o recurso ou rota não foi encontrado.

## A história

**Como** Usuário autenticado,
**eu quero** visualizar os detalhes completos de uma carona específica (oferecida ou disponível/solicitada) e ser direcionado a uma página de não encontrada caso a carona ou rota não exista,
**para que** eu possa consultar as informações da viagem antes de agir e navegar sem telas quebradas em endereços inválidos.

## Critérios de aceite

- [ ] **CA1 — Dado** que sou um Usuário autenticado e acesso a rota de detalhes de uma carona existente (`/rides/:id`) compatível com meu perfil, **quando** a navegação ocorre, **então** o sistema busca os dados da carona antes de exibir a tela e mostra origem, destino, ponto de encontro, data, horário, vagas disponíveis, status, selo do Modo Elas por Elas (quando ativo), dados do veículo (marca/modelo e cor, sem placa) e informações do motorista (nome, foto/avatar e nota média, sem telefone/contato), além de um botão para voltar.
- [ ] **CA2 — Dado** que sou um Usuário que não possui gênero feminino cadastrado e tento acessar `/rides/:id` de uma carona com Modo Elas por Elas ativo (`women_only: true`), **quando** o sistema processa a rota, **então** sou redirecionado para a página de "Página não encontrada" sem expor dados ou confirmar a existência da carona restrita (RN08).
- [ ] **CA3 — Dado** que tento acessar os detalhes de uma carona com identificador inexistente (ex.: `/rides/999999`), **quando** o sistema busca os dados da carona, **então** sou redirecionado para a página de "Página não encontrada" com opção de retorno para o início (`/home`).
- [ ] **CA4 — Dado** que sou Visitante ou Usuário autenticado e acesso qualquer endereço inválido que não corresponde a nenhuma rota da aplicação (ex.: `/qualquer-coisa`), **quando** o roteador avalia as rotas, **então** o sistema exibe a página de "Página não encontrada" com um link ou botão para voltar à página inicial (`/home`).
- [ ] **CA5 — Dado** que estou na página de "Página não encontrada" como Visitante não autenticado, **quando** clico na opção de voltar para a página inicial (`/home`), **então** o guard de autenticação redireciona para `/login`.
- [ ] **CA6 — Dado** que acesso `/rides/:id` e ocorre falha de rede ou erro interno do servidor (ex.: HTTP 500) ao carregar a carona, **quando** a requisição falha, **então** o sistema não redireciona para "Página não encontrada" e exibe um estado de erro amigável com botões de "Tentar novamente" e "Voltar".
- [ ] **CA7 — Dado** que sou Visitante não autenticado ou minha sessão expirou no meio da navegação para `/rides/:id` (HTTP 401), **quando** tento acessar a rota ou recarregar a página, **então** o sistema bloqueia o acesso aos dados da carona e redireciona para `/login`.

## Fora de escopo

- Solicitação ou reserva de vaga na carona, cancelamento de reserva e exibição de código PIN (escopo da US05).
- Ações de edição ou cancelamento da carona na tela de detalhes (escopo da US03).
- Exibição de telefone/contato do motorista ou placa do veículo antes da confirmação mútua de reserva (RN11).
- Avaliação pós-viagem de motorista ou passageiros (escopo da US07).

## Abandono no meio

- **Fechamento da aba ou recarregamento em `/rides/:id`:** Como a tela é somente leitura, não há mutação parcial de estado no servidor caso o usuário feche a aba durante o carregamento. Ao recarregar a página, a sessão é restaurada pelo `AuthService`; se estiver expirada ou ausente, o `authGuard` ou o `errorInterceptor` redireciona para `/login` (CA7).
- **Queda de conexão durante a busca da carona:** Caso a requisição de detalhes falhe por rede ou erro 500, o sistema evita o falso positivo de "Página não encontrada" e apresenta um estado de erro recuperável com opção de tentar novamente ou voltar (CA6).
- **Navegação de visitante para rota inválida:** O visitante visualiza apenas a página pública "Página não encontrada", sem exposição de dados internos; ao clicar em voltar para o início (`/home`), o `authGuard` redireciona naturalmente para `/login` (CA5).

## Assume que

| Premissa | Issue que fecha |
| --- | --- |
| Nenhuma premissa provisória pendente (a camada de dados de caronas já opera via `RideService` sobre a API REST configurada). | — |

## Dúvidas em aberto

| # | Dúvida | Quem responde |
| --- | --- | --- |
