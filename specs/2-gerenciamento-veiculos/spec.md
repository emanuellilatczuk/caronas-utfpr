---
issue: 2
status: rascunho   # rascunho | aprovada
---

# US02 — Gerenciamento de Veículos do Motorista

## O problema

Usuários autenticados da comunidade UTFPR que desejam ofertar caronas no PassAí ainda não conseguem cadastrar, consultar, editar ou remover seus veículos pela interface do aplicativo. Sem um veículo cadastrado e válido, o usuário não se habilita como Motorista para publicar ofertas de carona com segurança e identificação do automóvel.

## A história

**Como** Usuário autenticado,  
**eu quero** cadastrar, listar, editar e remover meus veículos (informando marca e modelo, cor, placa e vagas disponíveis),  
**para que** eu possa me habilitar como Motorista e vincular meu veículo às ofertas de carona na plataforma.

## Critérios de aceite

- [ ] **CA1 — Dado** que sou um Usuário autenticado na tela `"Cadastrar Veículo"` (`/profile/vehicles`, acessada pelo item `"Cadastrar Veículo"` no menu do Perfil), **quando** preencho marca e modelo, cor, placa válida (padrão antigo ou Mercosul) e vagas disponíveis (1 a 6) e confirmo, **então** a placa é normalizada (removendo espaços e hífen e convertendo para maiúsculas, em 7 caracteres), o veículo é salvo na coleção `vehicles`, passa a ser exibido na seção `"Meus Veículos"` e meu perfil fica apto a ofertar caronas.
- [ ] **CA2 — Dado** que acesso a tela `"Cadastrar Veículo"` (`/profile/vehicles`), **quando** possuo um ou mais veículos salvos, **então** a seção `"Meus Veículos"` exibe a lista completa dos meus veículos com marca e modelo, cor, placa e vagas disponíveis; **quando** não possuo veículos cadastrados, exibe um estado vazio com aviso amigável e sem botão de ação adicional.
- [ ] **CA3 — Dado** que estou na seção `"Meus Veículos"` com um veículo sem caronas ativas (`open` ou `in_progress`), **quando** seleciono editar, altero os dados válidos e salvo, **então** os dados atualizados (incluindo a placa normalizada) são persistidos no banco de dados e refletidos imediatamente na listagem.
- [ ] **CA4 — Dado** que seleciono remover um veículo que não possui caronas ativas (`open` ou `in_progress`), **quando** confirmo a exclusão no diálogo/modal de confirmação, **então** o veículo é removido permanentemente da minha lista.
- [ ] **CA5 — Dado** que estou cadastrando ou editando um veículo, **quando** insiro uma placa fora dos padrões válidos (padrão antigo `AAA0000`/`AAA-0000` ou Mercosul `AAA0A00` após normalização), **então** o sistema bloqueia o envio e exibe a mensagem `"Formato de placa inválido"`.
- [ ] **CA6 — Dado** que estou cadastrando ou editando um veículo, **quando** informo uma placa normalizada que já existe em outro registro da coleção `vehicles`, **então** o sistema bloqueia o salvamento e exibe a mensagem `"Esta placa já está cadastrada"`.
- [ ] **CA7 — Dado** que estou cadastrando ou editando um veículo, **quando** tento salvar omitindo campos obrigatórios ou informando vagas fora da faixa de 1 a 6, **então** o sistema impede o salvamento e destaca os campos não preenchidos ou inválidos.
- [ ] **CA8 — Dado** que um veículo está vinculado a pelo menos uma carona com status `open` ou `in_progress`, **quando** visualizo esse veículo na seção `"Meus Veículos"` ou tento alterá-lo/removê-lo, **então** o sistema aplica bloqueio total (botões de editar e excluir desabilitados na listagem com aviso explicativo de carona ativa vinculada, e bloqueio no serviço com a mensagem `"Não é possível alterar ou remover este veículo pois ele possui caronas agendadas. Cancele as caronas vinculadas antes de prosseguir"`). Caronas com status `completed` ou `cancelled` não acionam esse bloqueio.
- [ ] **CA9 — Dado** que estou salvando ou excluindo um veículo, **quando** ocorre falha de rede ou erro na API, **então** o sistema mantém os dados preenchidos no formulário e exibe uma mensagem amigável de erro permitindo nova tentativa.
- [ ] **CA10 — Dado** que comecei a preencher ou editar um veículo em `/profile/vehicles`, **quando** fecho a aba ou navego para outra rota antes de salvar, **então** o preenchimento é descartado sem rascunho automático; **quando** a sessão expira durante o uso, o usuário é redirecionado para `/login`.

## Fora de escopo

- Alterar o fluxo de redirecionamento do item `"Cadastrar Veículo"` fora do escopo definido ou implementar edição de perfil (`"Editar Perfil"`) no menu de Perfil.
- Publicação de ofertas de carona (`US03`), busca de caronas (`US04`) ou alteração de `driverGuard` além do vínculo já previsto na arquitetura com `VehicleService`.
- Upload de fotos do veículo ou validação de documentos (CRLV/CNH).
- Rascunho automático (`localStorage`) de formulário não salvo.

## Abandono no meio

- **Fechar a aba ou sair da rota durante o preenchimento/edição:** Como o cadastro de veículo tem apenas 4 campos simples, não há salvamento de rascunho automático; ao sair ou fechar a aba antes de confirmar, os dados digitados são descartados e a lista permanece intacta.
- **Falha de rede ou indisponibilidade da API durante envio ou exclusão:** Se a requisição ao `json-server` falhar ou expirar, o formulário preserva todos os valores preenchidos pelo usuário (no cadastro ou edição) e exibe uma mensagem amigável de erro para que ele tente novamente sem redigitar.
- **Cancelamento do diálogo de exclusão:** Se o usuário abrir o modal de confirmação de exclusão e desistir (fechar ou cancelar), o veículo permanece intacto na listagem.
- **Sessão expirada:** Caso a sessão do usuário expire antes ou durante uma ação em `/profile/vehicles`, o `authGuard` / fluxo de autenticação redireciona para `/login`.

## Assume que

| Premissa | Issue que fecha |
| --- | --- |
| A persistência de `vehicles` e a verificação de caronas vinculadas em `rides` rodam no `json-server` (`apps/api/db.json`) via `VehicleService`, com `// TODO` marcando a migração para o Supabase. | Entrega 3 (migração de dados para Supabase) |

## Dúvidas em aberto

| # | Dúvida | Quem responde |
| --- | --- | --- |
