---
issue: 36
status: rascunho   # rascunho | aprovada
---

# US10 — Aviso de Modo Offline e Indisponibilidade de Ações sem Rede

## O problema

Usuários do PassAí em deslocamento pelo campus ou em áreas com cobertura móvel instável frequentemente perdem a conexão com a internet no momento em que mais precisam consultar informações críticas da viagem (como a última carona confirmada e o Código PIN de Confirmação no embarque) ou tentar executar ações na aplicação. Hoje, sem um indicador claro de modo offline e sem bloqueio preventivo das ações que dependem do servidor, o usuário não percebe que está sem rede, tenta enviar formulários ou confirmar operações que falham silenciosamente ou geram erros genéricos, e corre o risco de perder o acesso visual aos dados já carregados ao reabrir ou recarregar o aplicativo.

## A história

**Como** Usuário autenticado,
**eu quero** visualizar um aviso claro quando meu dispositivo perder a conexão com a internet e ter as ações que dependem do servidor temporariamente desabilitadas com uma explicação,
**para que** eu saiba que estou sem rede e consiga consultar as informações já carregadas em cache (como minha última carona confirmada e o PIN de embarque) sem tentar executar operações que falhariam.

## Critérios de aceite

- [ ] **CA1 — Dado** que o usuário está utilizando a aplicação em qualquer rota (pública ou autenticada) e o dispositivo fica sem conexão com a internet (`navigator.onLine === false` ou evento `window` `offline`), **quando** o sistema detecta a perda de rede via serviço global reativo, **então** um banner fixo no topo (montado no shell raiz `app.html`, seguindo `docs/design-tokens.md` em layout mobile-first `360px+` e alto contraste) exibe o aviso `"Você está offline"` enquanto o conteúdo já carregado em tela permanece visível.
- [ ] **CA2 — Dado** que o dispositivo está em modo offline, **quando** o usuário visualiza telas com ações dependentes do servidor (login/cadastro, busca na Home, publicar carona em `/rides/new`, ações em `/rides`, detalhe da carona em `/rides/:id` — solicitar reserva, aceitar/recusar pedidos, validar PIN, iniciar/finalizar/cancelar viagem —, rotas salvas em `/profile/saved-routes` e veículos em `/profile/vehicles`), **então** os respectivos botões de ação ficam desabilitados (`[disabled]`) acompanhados de uma mensagem explicativa visível diretamente na interface (sem depender de `hover`/`title`) informando a indisponibilidade sem internet.
- [ ] **CA3 — Dado** que o aviso de modo offline está ativo, **quando** a conexão com a internet é restabelecida (evento `window` `online` com `navigator.onLine === true`), **então** o estado global volta automaticamente para online, o banner `"Você está offline"` é removido e os botões de ação retornam ao estado normal de operação.
- [ ] **CA4 — Dado** que o usuário autenticado carregou suas caronas enquanto estava online, **quando** a conexão cai ou ele abre/recarrega o PWA instalado já em modo offline, **então** o cache local (`localStorage`) e os `dataGroups` do Service Worker (`ngsw-config.json`, estratégia `freshness` para leitura) permitem visualizar a última carona confirmada/ativa, seu Código PIN de Confirmação e a última listagem/detalhe carregado de Minhas Caronas sem zerar o estado em tela.
- [ ] **CA5 — Dado** que o usuário acionou uma operação de escrita enquanto estava aparentemente online e a conexão cai durante a requisição em andamento, **quando** a requisição falha por erro de rede, **então** o botão sai imediatamente do estado de carregamento (*loading*), todos os dados preenchidos no formulário são preservados e uma mensagem clara informa que não foi possível concluir a operação por falta de conexão com a internet.
- [ ] **CA6 — Dado** que o usuário recarrega ou fecha e reabre o aplicativo estando sem rede (ou realiza logout quando online), **quando** a aplicação inicializa sem conexão, **então** o banner `"Você está offline"` é exibido imediatamente desde o carregamento inicial; além disso, o cache local da última carona/PIN no `localStorage` é limpo no logout para não expor dados entre sessões distintas.

## Fora de escopo

- Fila de sincronização automática offline (*background sync* / *replay* de mutações ao reconectar).
- Alteração do estado global de modo offline por falhas pontuais de requisições HTTP (como status `0` quando `navigator.onLine === true`), que seguem o tratamento próprio de cada fluxo/interceptor.
- Tela ou fluxo de avaliação pós-viagem (US07).
- Edição ou criação de novos registros em cache local para envio posterior.

## Abandono no meio

- **Queda de rede no meio do envio de formulário:** se o usuário clicar em salvar/publicar/solicitar/validar PIN e a rede cair antes da resposta do servidor, a tela não pode ficar travada em estado de *loading* infinito nem limpar os campos preenchidos; a mensagem de erro de conexão deve orientar o usuário mantendo os dados no formulário para nova tentativa quando a rede retornar (coberto no **CA5**).
- **Fechamento ou recarregamento da aba/PWA em modo offline:** se o usuário fechar o app ou ativar o modo avião e abrir o PWA instalado do zero, o serviço global deve ler `navigator.onLine` na inicialização para mostrar imediatamente o banner `"Você está offline"` e bloquear ações de escrita, enquanto o `localStorage` e o `ngsw-config.json` garantem a leitura da última carona confirmada e do PIN de embarque (coberto nos **CA4** e **CA6**).
- **Troca de conta / logout:** se o usuário encerrar a sessão, os dados em `localStorage` referentes à última carona confirmada e ao PIN devem ser apagados para evitar vazamento de informações para outro usuário no mesmo dispositivo (coberto no **CA6**).

## Assume que

| Premissa | Issue que fecha |
| --- | --- |
| Nenhuma premissa pendente: todas as telas citadas no CA2 e a configuração base de PWA já estão integradas na `develop`. | — |

## Dúvidas em aberto

| # | Dúvida | Quem responde |
| --- | --- | --- |
