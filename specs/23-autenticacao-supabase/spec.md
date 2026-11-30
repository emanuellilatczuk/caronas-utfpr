---
issue: 23
status: rascunho   # rascunho | aprovada
---

# US08 — Autenticação Real com Supabase, Proteção de Rotas e Envio de Token

## O problema

Atualmente a autenticação do PassAí utiliza um serviço simulado apoiado no `json-server` (`http://localhost:3000/users`) e tokens fictícios salvos em `localStorage`, sem validação real de identidade, sem emissão de JWT confiável e sem envio de credenciais autenticadas nas requisições HTTP. Isso impede a persistência segura de sessão entre recarregamentos, não protege adequadamente a comunicação com a API e mantém dados simulados de usuário no código.

## A história

**Como** Visitante ou Usuário autenticado,  
**eu quero** criar conta e realizar login utilizando a autenticação real do Supabase, com proteção automática das telas internas e envio do token JWT nas requisições,  
**para que** minha sessão seja persistida e validada de forma segura sem depender de usuários simulados.

## Critérios de aceite

- [ ] **CA1 — Dado** que sou um Visitante na tela de cadastro (`/register`), **quando** preencho nome completo, e-mail institucional válido (`@alunos.utfpr.edu.br` ou `@utfpr.edu.br`), senha com no mínimo 8 caracteres e gênero e envio, **então** o sistema cria minha conta no Supabase Auth (salvando `name` e `gender` em `user_metadata`), inicia minha sessão automaticamente e redireciona para `/home`.
- [ ] **CA2 — Dado** que sou um Usuário cadastrado na tela de login (`/login`), **quando** informo e-mail institucional e senha válidos e clico em "Entrar", **então** o sistema autentica via Supabase Auth e redireciona para `/home`.
- [ ] **CA3 — Dado** que estou na tela de cadastro ou login, **quando** informo um e-mail com formato inválido ou fora dos domínios institucionais `@alunos.utfpr.edu.br` e `@utfpr.edu.br`, **então** o envio é bloqueado com destaque visual e mensagem de erro específica no campo.
- [ ] **CA4 — Dado** que estou na tela de cadastro, **quando** insiro uma senha com menos de 8 caracteres, **então** o sistema bloqueia o envio e exibe `"A senha deve ter pelo menos 8 caracteres"`.
- [ ] **CA5 — Dado** que estou na tela de login, **quando** informo credenciais inválidas no Supabase Auth, **então** o sistema exibe `"E-mail ou senha inválidos"` em português sem indicar qual campo falhou.
- [ ] **CA6 — Dado** que estou na tela de cadastro, **quando** tento cadastrar um e-mail já existente no Supabase Auth, **então** o sistema exibe `"Este e-mail já está em uso"` e preserva os demais campos preenchidos (exceto a senha).
- [ ] **CA7 — Dado** que estou na tela de cadastro e o Supabase Auth cria o usuário sem retornar uma sessão ativa, **quando** o envio conclui, **então** o sistema exibe uma mensagem informativa em português orientando a verificar o e-mail e redireciona para `/login`.
- [ ] **CA8 — Dado** que sou um Visitante não autenticado, **quando** tento acessar diretamente uma rota interna (`/home`, `/profile`, `/profile/saved-routes` ou demais rotas internas), **então** o `authGuard` bloqueia o acesso e redireciona para `/login`.
- [ ] **CA9 — Dado** que estou autenticado, **quando** tento acessar `/login` ou `/register`, **então** o `guestGuard` intercepta a navegação e redireciona para `/home`.
- [ ] **CA10 — Dado** que estou autenticado em uma rota interna, **quando** recarrego a página (`F5`), **então** os guards aguardam a resolução assíncrona de `supabase.auth.getSession()` e minha sessão é restaurada automaticamente sem me desconectar nem redirecionar indevidamente para `/login`.
- [ ] **CA11 — Dado** que estou autenticado, **quando** o aplicativo dispara requisições HTTP, **então** o `authInterceptor` anexa o cabeçalho `Authorization: Bearer <token>` contendo o JWT emitido pelo Supabase **exclusivamente** nas requisições destinadas à `environment.apiUrl`, não enviando o token para APIs externas públicas (como o ViaCEP).
- [ ] **CA12 — Dado** que estou autenticado e uma requisição à API retorna HTTP `401` (sessão expirada ou inválida), **quando** o `errorInterceptor` intercepta a resposta, **então** a sessão local é encerrada (`signOut`) e sou redirecionado para `/login`.
- [ ] **CA13 — Dado** que estou autenticado, **quando** clico em sair (logout), **então** a sessão é encerrada no Supabase Auth (`signOut`), o estado local é limpo e sou redirecionado para `/login`.
- [ ] **CA14 — Dado** que o Supabase Auth está inacessível por falha de rede ou timeout, **quando** tento cadastrar, fazer login ou restaurar a sessão no `F5`, **então** o sistema trata o erro sem travar, exibindo `"Não foi possível conectar ao servidor de autenticação. Tente novamente."` nas telas de autenticação e redirecionando para `/login` caso o `F5` ocorra sem sessão válida.

## Fora de escopo

- Fluxo de recuperação ou redefinição de senha ("Esqueci a senha").
- Migração das coleções de negócio (rotas salvas, caronas, veículos, solicitações, avaliações) do `json-server` para o banco Postgres do Supabase.
- Integração com SSO institucional da UTFPR ou provedores OAuth de terceiros.
- Tela dedicada de confirmação de e-mail (a confirmação está desativada no Supabase; há apenas tratamento informativo de fallback em CA7).

## Abandono no meio

- **Recarregar a página (`F5`) ou reabrir a aba em rota protegida:** A leitura da sessão no Supabase (`getSession()`) é assíncrona. Sem aguardar sua conclusão antes da avaliação de `authGuard` e `guestGuard`, o usuário seria redirecionado para `/login` antes da restauração da sessão. Por isso os guards aguardam a inicialização da sessão (CA10).
- **Expiração ou revogação do token JWT com o app aberto:** Se o token expirar ou for invalidado entre requisições, chamadas subsequentes à API retornarão `401`. O `errorInterceptor` intercepta o `401`, executa o encerramento da sessão local e redireciona para `/login` (CA12).
- **Queda de rede ou indisponibilidade do Supabase Auth:** Se a conexão falhar durante cadastro, login ou restauração inicial de sessão, a aplicação não pode ficar presa em estado de carregamento nem quebrar com erro não tratado; exibe mensagem clara em português e, sem sessão válida no `F5`, encaminha para `/login` (CA14).
- **Cadastro criado sem sessão imediata:** Caso o Supabase retorne usuário sem sessão ativa mesmo com a confirmação desativada por padrão, o usuário recebe orientação para verificar o e-mail e é redirecionado para `/login` (CA7).

## Assume que

| Premissa | Issue que fecha |
| --- | --- |
| Apenas a identidade e autenticação migram para o Supabase Auth; os dados de negócio (rotas salvas, caronas, veículos, etc.) permanecem temporariamente no `json-server` (`environment.apiUrl`) até a migração completa para o Postgres do Supabase | Próxima entrega (migração das entidades de negócio para o Supabase Postgres) |

## Dúvidas em aberto

| # | Dúvida | Quem responde |
| --- | --- | --- |
