# 🛠️ Architecture / SSD

**Projeto:** PassAí — Caronas Universitárias UTFPR  
**Versão:** 1.2.0  
**Última atualização:** 2026-12-01  

> 🤖 **O `prd.md` responde _o quê_ o produto faz. Este responde _onde as coisas moram e como se chamam_.** Detalhe de tela — contrato específico de um formulário, máquina de estados interna de uma tela — **não** se decide aqui: isso é trabalho da spec de cada história.  
> (No texto oficial da disciplina este documento é o `ssd.md` — ID31.)  
> Decisões registradas e consolidadas através do workflow `/utf-architecture`.

---

## 🤖 1. Fontes de Contexto para a IA

> Onde a IDE agêntica busca a verdade. **Isto é o índice; a configuração mora nos arquivos** — documento não configura ferramenta.

| Fonte | Onde consultar / configurar | Serve para |
| :---- | :-------------------------- | :--------- |
| Constituição da IA | `.agents/rules/utf-rules.md` (via `AGENTS.md`) | Regras inegociáveis: fases do SDD, limite de 2 rodadas, revisores distintos, Gitflow |
| Fluxos da IA | `.agents/workflows/` | Workflows operacionais: `/utf-prd`, `/utf-design`, `/utf-architecture`, `/utf-setup`, `/utf-backlog`, `/utf-issue`, `/utf-task`, `/utf-tutor` |
| Agentes (subagentes) | `.agents/agents/` (cascas em `.claude/`, `.cursor/`, `.opencode/`) | Implementador, revisores de código e conformidade, auditor final e tutor |
| Ficha da disciplina | `docs/checklist.md` | Regras do projeto, Indicadores de Desempenho (IDs) e entregas |
| Tokens & PWA | `docs/design-tokens.md` | Paleta de cores, tipografia, breakpoints e identidade PWA (IDs 2, 3, 5) |
| Protótipo Stitch | [Protótipo no Stitch](https://stitch.google.com/preview/7057279136565611126?node-id=069440b5e4e9464a9fedad673abb25bf) | Telas, jornadas, componentes e hierarquia visual (ID1) |
| Servidores MCP | Context7, GitHub MCP, Supabase MCP | Contexto de documentação atualizada, automação de issues/PRs e BaaS (ID32) |

---

## 📦 2. Stack Tecnológica

> Definição **estrita**: nenhuma dependência entra sem aparecer aqui. Esta seção e o `package.json` contam a mesma história.

- **Frontend:** **Angular 20+** com detecção de mudanças **Zoneless** (`provideExperimentalZonelessChangeDetection()`).
- **Padrões de código obrigatórios da disciplina (IDs 4, 6, 7, 9, 10–15):**
  - **Standalone estrito (ID4):** Aplicação e componentes 100% standalone (sem NgModules). Não se declara `standalone: true` redundante no decorator.
  - **Fluxo de controle moderno (IDs 6, 7):** `@if` e `@switch` para renderização condicional; `@for` obrigatoriamente acompanhado de `track` único (ex.: `track item.id`).
  - **Deferrable Views (ID9):** Uso de `@defer (on viewport)` ou `@defer (on idle)` com blocos `@placeholder` e `@loading` para otimizar carregamento de listas e elementos pesados.
  - **Signals como fonte de verdade (IDs 10, 11, 12, 13):**
    - Todo estado reativo reside em Signals (`signal()`, `computed()`).
    - One-way binding via `{{ }}` e `[property]`.
    - Event binding via `(event)` disparando métodos que alteram Signals.
    - Two-way binding bidirecional exclusivamente via função moderna `model()`.
    - Efeitos colaterais restritos a `effect()` (ex.: sincronização com localStorage ou telemetria).
  - **Comunicação entre componentes (ID14):** Funções `input()` e `output()` tipadas para comunicação hierárquica pai-filho.
  - **Injeção de dependências (ID15):** Exclusivamente via função `inject()`, proibida injeção por construtor.
  - **Formatação declarativa (ID8):** Pipes nativos (`date`, `currency`) e pipes customizados (ex.: máscara de placa Mercosul/antiga, formato de telefone).
- **Framework CSS (ID5):** **Tailwind CSS** configurado para consumir os tokens semânticos definidos em `docs/design-tokens.md`.
- **Experiência PWA (ID3):** Configurado via `@angular/pwa` (`manifest.webmanifest`, ícones 192px/512px, tema `#4D389B`, display `standalone`, banner de fallback offline mantendo última carona/PIN visível).
- **Dados (em duas fases):**
  - **MVP (Entrega 2):** **json-server** com dados locais persistidos em `apps/api/db.json`.
  - **Entrega 3:** **Supabase** (IDs 21, 22): PostgreSQL com Row Level Security (RLS); Supabase Auth com JWT pelo `@supabase/supabase-js` (só login e sessão); dados pela API REST do Supabase (`/rest/v1/…`) chamada com o `HttpClient`. O SQL das tabelas e das regras é versionado em `supabase/schema.sql`, na raiz.
- **Testes e Lint (ID33):**
  - Suíte de testes: Angular CLI test runner executando testes unitários em arquivos `.spec.ts` focados em regras de negócio e Services.
  - Linter: `angular-eslint` oficial integrado ao CLI.
  - Formatador: `prettier` e `eslint-config-prettier` na raiz do monorepo.
  - Comandos exatos:
    - Execução da suíte de testes: `npm run test -w apps/web` (ou `ng test --watch=false`)
    - Execução do linter: `npm run lint -w apps/web` (ou `ng lint`)
    - Formatação do código: `npm run format`

---

### 🌐 2.1. Camada de Dados — Regras Estruturais

- **Componente não fala com o servidor:** Todo acesso a dados e chamadas externas passam obrigatoriamente por **Services** em `core/services/` injetados via `inject()` (ID15). Nenhuma tela ou componente realiza chamadas HTTP ou interage diretamente com o SDK do banco.
- **Isolamento da troca de dados (E2 → E3):** A troca do json-server pelo Supabase mexe só nos arquivos de Service. A interface pública, os métodos e os Signals consumidos pelos componentes continuam idênticos: **nenhuma tela muda**. Se uma tela precisar mudar, é sinal de que ela falava com o servidor por fora do service.
- **Dados pelo `HttpClient`, login pelo SDK (E3):** Os Services de dados continuam usando o `HttpClient` e passam a falar direto com a API REST do Supabase (`{supabaseUrl}/rest/v1/<tabela>`), com a chave publicável no cabeçalho `apikey` e o JWT do usuário no `Authorization: Bearer <token>`. O `@supabase/supabase-js` fica restrito ao `AuthService` (cadastro, login, sessão). **Por quê:** o SDK faz as próprias requisições por fora do `HttpClient`, então os interceptors (`authInterceptor` e `errorInterceptor`) nunca as veriam. Pela REST, toda requisição de dados passa por eles. Sem o JWT, o Supabase trata a chamada como visitante (`anon`), e as regras do §5.4 negam tudo.
- **Autenticação e Sessão JWT (ID21):**
  - `AuthService` integra-se ao **Supabase Auth** (`@supabase/supabase-js`) para cadastro e login com e-mail e senha, gerenciando o token **JWT** (`access_token`), refresh token e persistência da sessão via `onAuthStateChange` e Angular Signals.
  - Os guards (`authGuard` e `guestGuard`) validam a sessão ativa antes da navegação, enquanto o `authInterceptor` anexa o cabeçalho `Authorization: Bearer <token>` às requisições HTTP.
- **Interceptors Funcionais (ID23):**
  - `authInterceptor`: Interceptor funcional provido em `app.config.ts` que injeta o cabeçalho `Authorization: Bearer <token>` em todas as requisições autenticadas.
  - `errorInterceptor`: Interceptor funcional que captura respostas HTTP de erro (401, 403, 404, 500), padroniza notificações ao usuário e redireciona para login em caso de sessão expirada.
- **Integração com API Pública (ID20):** Service dedicado para consulta assíncrona GET à API pública do **ViaCEP** (`https://viacep.com.br/ws/{cep}/json/`) para preenchimento ágil de endereços e pontos de encontro.
- **Ponte Assíncrono ↔ Reativo (ID25):** Uso das funções `toSignal()` e `toObservable()` do `@angular/core/rxjs-interop` para converter fluxos RxJS em Signals consumíveis nos templates de forma limpa e síncrona.
- **Formulários Reativos (ID24):** Utilização estrita de `ReactiveFormsModule` e `NonNullableFormBuilder`, validações síncronas/assíncronas com mensagens de erro claras sob os inputs, e botão de submit desabilitado via `[disabled]="form.invalid"`.
- **Notificações (RN09, RN15, RN22):** Toda notificação é um registro da entidade `notifications`, criado somente pelo `NotificationService` (`core/services/`) quando um Service de domínio executa o evento correspondente (ex.: ao cancelar uma carona, o `RideService` pede a notificação dos passageiros afetados). A central de notificações e o contador do cabeçalho leem um Signal desse service. Não há push, e-mail ou SMS (Fora de Escopo no PRD).
- **Expiração de solicitações (RN22):** `ride_requests.expires_at` é calculado na criação da solicitação, a partir do tempo que falta para `rides.departure_time`, conforme as faixas da RN22 (os valores moram só no PRD). Como o json-server não tem agendador, no MVP o `RideRequestService` marca como `expired` (e notifica o passageiro) toda solicitação `pending` com `expires_at` vencido, no momento em que as solicitações são lidas. Na Entrega 3 essa verificação passa para uma rotina agendada no Supabase, sem mudar a interface pública do Service.

---

## 🗂️ 3. Estrutura do Projeto

```text
.
├── .agents/                    # Constituição da IA, fluxos de trabalho e subagentes
├── AGENTS.md                   # Ponto de entrada das regras da IDE agêntica
├── README.md                   # Vitrine do projeto com checklist, links e diagrama ER
├── docs/                       # prd.md, architecture.md, design-tokens.md, checklist.md
├── specs/                      # Especificações funcionais e planos por história implementada
├── package.json                # Raiz do workspace (npm workspaces) com scripts unificados
├── supabase/
│   └── schema.sql              # Tabelas, chaves e regras por linha (RLS) do Supabase (E3)
└── apps/
    ├── web/                    # Aplicação Angular 20+ (SPA / PWA)
    │   ├── src/
    │   │   ├── app/
    │   │   │   ├── core/       # Singletons globais: services, guards, interceptors, models
    │   │   │   ├── shared/     # Componentes reutilizáveis, pipes, diretivas e layouts
    │   │   │   └── features/   # Domínios de negócio funcionais
    │   │   │       ├── auth/
    │   │   │       ├── rides/
    │   │   │       ├── vehicles/
    │   │   │       ├── saved-routes/
    |   |   |       ├── profile/
    │   │   │       ├── reviews/  
    │   │   │       └── notifications/
    │   │   ├── environments/   # Configurações de ambiente (desenvolvimento / produção)
    │   │   └── manifest.webmanifest
    │   └── package.json
    └── api/                    # Reservada para backend futuro (no MVP guarda o db.json)
        ├── README.md           # Nota de reserva da pasta
        └── db.json             # Base de dados mock para json-server no MVP
```

---

### 📦 3.1. A Raiz do Monorepo (npm workspaces)

O `package.json` na raiz gerencia os subprojetos e provê os scripts orquestrados:

```json
{
  "name": "caronas-utfpr",
  "private": true,
  "workspaces": [
    "apps/*"
  ],
  "scripts": {
    "start": "npm run start -w apps/web",
    "build": "npm run build -w apps/web",
    "test": "npm run test -w apps/web",
    "lint": "npm run lint -w apps/web",
    "format": "prettier --write .",
    "api": "json-server --watch apps/api/db.json --port 3000"
  }
}
```

---

### 🧱 3.2. Organização Interna do App (`apps/web/src/app/` — Feature-Driven)

A organização segue a divisão em três camadas modulares:

1. **`core/`**: Serviços singleton de infraestrutura, autenticação e dados (`core/services/`), guards de rota funcionais (`core/guards/`), interceptors HTTP funcionais (`core/interceptors/`) e interfaces/tipos globais (`core/models/`).
2. **`shared/`**: Componentes de interface reutilizáveis (botões estilizados, campos de input, badges de status, modais genéricos), pipes customizados (formatação de placa, data/hora amigável) e layouts comuns.
3. **`features/`**: Módulos de domínio organizados por caso de uso (`auth`, `rides`, `vehicles`, `saved-routes`, `profile`, `reviews`, `notifications`). Cada feature contém suas páginas e subcomponentes específicos.

**Regras estritas de dependência:**
- `features/` podem importar artefatos de `core/` e de `shared/`.
- `shared/` pode importar tipos de `core/models/`, mas **nunca** importa nada de `features/`.
- `core/` **não** importa nada de `shared/` nem de `features/`.
- **Uma feature NUNCA importa diretamente de outra feature.** A comunicação inter-domínios é realizada exclusivamente por parâmetros de rota na URL ou por serviços centrais em `core/services/`.

---

## 🧭 4. Roteamento e Navegação (SPA)

A navegação adota a API funcional moderna do Angular (IDs 16, 17, 18, 19):

- **Configuração:** `provideRouter` configurado em `app.config.ts` com a flag `withComponentInputBinding()`, permitindo que route params (`:id`) e query params (`?filtro=`) sejam vinculados diretamente a Signals `input()` nos componentes de página (IDs 16, 17).
- **Layouts e Rotas Filhas (ID18):** Estrutura de rotas aninhadas (`children: [...]`) utilizando layouts com componente casca (barra superior e barra de navegação inferior permanente para dispositivos móveis).
- **Functional Route Guards (ID19):**
  - `authGuard`: Bloqueia rotas protegidas para usuários não autenticados, redirecionando para `/login`.
  - `guestGuard`: Impede que usuários já autenticados acessem telas de login ou cadastro, redirecionando para `/home`.
  - `driverGuard`: Garante que apenas usuários com ao menos um veículo cadastrado (consultado via `VehicleService`) publiquem ofertas de carona. Ser Motorista é uma condição derivada do veículo, não um papel salvo no usuário.
- **Lazy Loading:** Todas as rotas de features utilizam `loadComponent: () => import(...)` ou `loadChildren: () => import(...)` para carregar o bundle sob demanda.

---

## 🗄️ 5. Arquitetura de Dados (BaaS)

### 📖 5.1. Glossário Técnico (Mapeamento PT-BR → EN)

> Dados, código e banco de dados **estritamente em inglês**. Interface visual e mensagens ao usuário **em português**.

| Termo PRD (PT-BR) | Entidade / Tabela (EN) | Atributos Principais |
| :---------------- | :--------------------- | :------------------- |
| **Usuário** (Motorista / Passageiro) | `users` | `id` (PK, uuid, = `auth.users.id`), `name`, `email` (UK), `gender` ('female' \| 'male' \| 'other'), `avatar_url`, `created_at` |
| **Veículo** | `vehicles` | `id` (PK, uuid), `user_id` (FK), `brand_model`, `color`, `plate` (UK), `seats` (int ≥ 1), `created_at` |
| **Rota Salva** | `saved_routes` | `id` (PK, uuid), `user_id` (FK), `name`, `origin`, `destination`, `preferred_time`, `days_of_week` (string[]), `women_only` (boolean), `created_at` |
| **Carona (Viagem)** | `rides` | `id` (PK, uuid), `driver_id` (FK), `vehicle_id` (FK), `origin`, `destination`, `departure_time`, `total_seats`, `available_seats`, `meeting_point`, `women_only` (boolean), `status` ('open' \| 'in_progress' \| 'completed' \| 'cancelled'), `created_at` |
| **Solicitação de Carona** | `ride_requests` | `id` (PK, uuid), `ride_id` (FK), `passenger_id` (FK), `status` ('pending' \| 'accepted' \| 'rejected' \| 'cancelled' \| 'expired'), `meeting_point_requested`, `expires_at`, `created_at`, `validated_at` |
| **Código PIN de Confirmação** | `ride_request_pins` | `request_id` (PK, FK → `ride_requests`), `passenger_id` (FK), `pin_code` (char 4), `created_at` |
| **Avaliação** | `reviews` | `id` (PK, uuid), `ride_id` (FK), `reviewer_id` (FK), `reviewed_id` (FK), `rating` (int 1-5), `comment`, `created_at` |
| **Notificação** | `notifications` | `id` (PK, uuid), `user_id` (FK, destinatário), `ride_id` (FK), `type` ('request_received' \| 'request_rejected' \| 'request_expired' \| 'booking_cancelled' \| 'ride_cancelled'), `message`, `read_at`, `created_at` |

**Decisões de modelagem desta tabela:**

- **Motorista não é uma coluna.** Segue o PRD: Motorista é o usuário que possui veículo cadastrado. Por isso `users` não tem `role`, e o `driverGuard` consulta os veículos via `VehicleService`. Não existe papel salvo para dessincronizar do veículo.
- **Nomes de status.** O PRD e o código usam o mesmo conceito com nomes diferentes: Pendente = `pending`, Confirmada = `accepted`, Recusada = `rejected`, Cancelada = `cancelled`, Expirada = `expired`. A interface mostra o termo do PRD; o código usa o termo em inglês.
- **Vagas.** `vehicles.seats` é a capacidade de passageiros do veículo (US02). `rides.total_seats` é o que o motorista oferta em cada carona (1 a 6, RN07), pré-preenchido com `vehicles.seats`. `rides.available_seats` é o que sobra após as reservas confirmadas (RN12).
- **Nota média (RN20) é calculada, não guardada.** É a média de `reviews.rating` onde `reviewed_id` é o usuário, derivada pelo service a cada leitura. `users` não tem coluna de nota, então não há dado duplicado para atualizar à mão.
- **`users` espelha a conta do Supabase Auth (E3).** `users.id` é o mesmo `id` de `auth.users`. A linha é criada pelo próprio banco quando a conta nasce no Auth, a partir do nome e do gênero informados no cadastro. Para as regras do banco, o gênero que vale é o de `users.gender`, e não o metadado da conta no Auth.
- **O PIN mora fora da solicitação.** A regra do banco protege a linha inteira, e não uma coluna: se o PIN ficasse em `ride_requests`, o motorista, que precisa ler a solicitação, leria o PIN junto (quebrando a RN13). Por isso ele fica em `ride_request_pins`, uma tabela que só o passageiro lê. `passenger_id` se repete ali de propósito, para a regra do banco saber quem é o dono sem precisar consultar outra tabela.
- **Telefone fica de fora por enquanto (RN11).** Nenhuma história coleta o telefone, e `users` é lida por qualquer pessoa logada (é de lá que saem o nome e a foto na busca). Quando uma história pedir o telefone, ele ganha uma tabela própria, que só quem tem reserva confirmada com a pessoa consegue ler.

---

### 📊 5.2. Diagrama ER (Mermaid)

> Este diagrama representa o modelo relacional normalizado do banco de dados (Supabase/PostgreSQL; no MVP, espelhado no `db.json`).  
> Em cada tabela, a coluna marcada com **"dono"** é a que guarda quem é o dono da linha: é ela que as regras do §5.4 comparam com o usuário logado (`auth.uid()`).

```mermaid
erDiagram
    USERS ||--o{ VEHICLES : "possui"
    USERS ||--o{ SAVED_ROUTES : "cadastra"
    USERS ||--o{ RIDES : "oferece como motorista"
    USERS ||--o{ RIDE_REQUESTS : "solicita como passageiro"
    USERS ||--o{ RIDE_REQUEST_PINS : "ve o proprio PIN"
    USERS ||--o{ REVIEWS : "avalia ou recebe avaliacao"
    VEHICLES ||--o{ RIDES : "utilizado em"
    RIDES ||--o{ RIDE_REQUESTS : "possui solicitacoes"
    RIDE_REQUESTS ||--o| RIDE_REQUEST_PINS : "gera PIN ao ser aceita"
    RIDES ||--o{ REVIEWS : "gera avaliacoes"
    USERS ||--o{ NOTIFICATIONS : "recebe"
    RIDES ||--o{ NOTIFICATIONS : "origina"

    USERS {
        uuid id PK "dono - mesmo id de auth.users"
        string name
        string email UK
        string gender
        string avatar_url
        timestamp created_at
    }

    VEHICLES {
        uuid id PK
        uuid user_id FK "dono"
        string brand_model
        string color
        string plate UK
        int seats
        timestamp created_at
    }

    SAVED_ROUTES {
        uuid id PK
        uuid user_id FK "dono"
        string name
        string origin
        string destination
        time preferred_time
        string days_of_week
        boolean women_only
        timestamp created_at
    }

    RIDES {
        uuid id PK
        uuid driver_id FK "dono - o motorista"
        uuid vehicle_id FK
        string origin
        string destination
        timestamp departure_time
        int total_seats
        int available_seats
        string meeting_point
        boolean women_only
        string status
        timestamp created_at
    }

    RIDE_REQUESTS {
        uuid id PK
        uuid ride_id FK "o motorista dessa carona tambem decide"
        uuid passenger_id FK "dono - o passageiro"
        string status
        string meeting_point_requested
        timestamp expires_at
        timestamp created_at
        timestamp validated_at
    }

    RIDE_REQUEST_PINS {
        uuid request_id PK, FK
        uuid passenger_id FK "dono - unico que le"
        string pin_code
        timestamp created_at
    }

    REVIEWS {
        uuid id PK
        uuid ride_id FK
        uuid reviewer_id FK "dono - quem avaliou"
        uuid reviewed_id FK
        int rating
        string comment
        timestamp created_at
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK "dono - o destinatario"
        uuid ride_id FK
        string type
        string message
        timestamp read_at
        timestamp created_at
    }
```

---

### 🔒 5.3. Segredos e Ambientes

> Chaves do BaaS: a chave publicável (*anon / publishable key*) do Supabase é pública por design e reside nos arquivos de ambiente do frontend (`apps/web/src/environments/environment.ts` e `environment.development.ts`). A integridade e segurança dos dados são garantidas por regras de **Row Level Security (RLS)** no banco de dados.  
> **Chaves mestras ou service role keys NUNCA são expostas ou comitadas no repositório.**

| Fase | Aplicação roda em | Fonte de dados | Configuração de URL / Chave |
| :--- | :----------------- | :------------- | :-------------------------- |
| **Local (Transição Auth)** | `ng serve` (localhost:4200) | Auth: Supabase / Dados: json-server (`apps/api/db.json` na porta 3000) | `apiUrl`, `supabaseUrl` e `supabaseKey` em `environment.development.ts` |
| **Local (E3 Completo)** | `ng serve` (localhost:4200) | Supabase (Projeto Cloud) | `supabaseUrl` + `supabaseKey` em `environment.development.ts` |
| **Produção (E3)** | Vercel ou Render (HTTPS) | Supabase (Projeto Cloud Produção) | `supabaseUrl` + `supabaseKey` injetados no build em `environment.ts` |

---

### 🔐 5.4. Regras por Linha (RLS) — em Português

> 🎓 **O guard é a placa na porta; a regra no banco é a fechadura.** Tudo o que roda no navegador pode ser alterado por quem usa o app. Quem protege os dados de verdade são as regras abaixo, escritas no próprio banco (`supabase/schema.sql`).  
> Estas regras são **decisão de produto** da equipe: derivam do PRD (§3 "Não pode" e RNs) e, onde o PRD não responde, da decisão registrada aqui.

**Valem para todas as tabelas:**

- **Toda tabela nasce com as regras ligadas.** Uma tabela sem regra fica aberta para qualquer pessoa que tenha a chave publicável, e essa chave é pública.
- **Visitante não vê nada.** Quem não entrou no app não lê, não cria, não muda e não apaga nenhuma linha de nenhuma tabela (PRD §3, Visitante).
- **O que não está liberado está proibido.** Se uma ação não aparece abaixo para uma tabela, ninguém consegue fazê-la pelo app.
- **Ninguém age em nome de outra pessoa.** Ao criar uma linha, a coluna dona tem que ser a própria pessoa logada.

#### `users` — perfis (dono: `id`)

- **Ver:** qualquer pessoa que entrou vê os perfis (nome, foto e gênero), porque a busca mostra quem é o motorista (US04).
- **Criar:** ninguém cria pelo app. O banco cria o perfil sozinho quando a conta nasce no Supabase Auth.
- **Mudar:** cada pessoa muda só o próprio perfil, inclusive o gênero (decisão da equipe). O e-mail muda só pelo Auth.
- **Apagar:** ninguém apaga pelo app.

#### `vehicles` — veículos (dono: `user_id`)

- **Ver:** qualquer pessoa que entrou vê os veículos, porque a busca mostra o modelo e a cor do carro do motorista (US04).
- **Criar:** cada pessoa cadastra veículos só em seu próprio nome.
- **Mudar:** só o dono muda o veículo dele, e não pode trocar a placa enquanto houver carona aberta ou em andamento com aquele veículo (RN05).
- **Apagar:** só o dono apaga o veículo dele, e só se o veículo não tiver carona aberta ou em andamento (RN05).

#### `saved_routes` — rotas salvas (dono: `user_id`)

- **Ver, criar, mudar e apagar:** só o dono. Ninguém mais vê as rotas salvas de outra pessoa, nem para gerar sugestões: a sugestão cruza as **minhas** rotas com as caronas abertas (US06).

#### `rides` — caronas (dono: `driver_id`)

- **Ver:** qualquer pessoa que entrou vê as caronas **abertas**. As caronas em andamento, concluídas ou canceladas só são vistas pelo motorista e por quem pediu vaga nelas (decisão da equipe).
- **Modo Elas por Elas (RN08):** uma carona do Modo Elas por Elas só aparece para quem tem gênero feminino no perfil, seja qual for o status dela. O banco confere o gênero a cada leitura, e não só a tela.
- **Criar:** só quem tem veículo publica carona, sempre em nome próprio e com um veículo que seja seu (RN04). Só uma motorista com gênero feminino pode ligar o Modo Elas por Elas (RN08).
- **Mudar:** só o motorista muda a carona dele (cancelar, iniciar, finalizar). O passageiro nunca altera a carona (PRD §3, Passageiro).
- **Vagas (RN12, RN15):** ninguém edita as vagas restantes à mão. Quem desconta uma vaga (no aceite) e quem devolve uma vaga (quando o passageiro cancela uma reserva confirmada) é o banco, junto com a mudança de status da solicitação. Assim, duas pessoas nunca ficam com a última vaga (US05).
- **Apagar:** ninguém apaga carona. O motorista cancela, e a carona continua no histórico (decisão da equipe).

#### `ride_requests` — solicitações de vaga (dono: `passenger_id`; o motorista da carona também participa)

- **Ver:** o passageiro vê as próprias solicitações, e o motorista vê as solicitações das caronas dele. Ninguém mais vê.
- **Criar:** cada pessoa pede vaga só em nome próprio, só em carona aberta, com vaga sobrando, que não seja a sua própria, e, se a carona for do Modo Elas por Elas, só se tiver gênero feminino no perfil (RN08, RN12). Toda solicitação nasce Pendente.
- **Mudar:**
  - o motorista da carona aceita ou recusa uma solicitação Pendente;
  - o passageiro cancela a própria solicitação, Pendente ou Confirmada, antes do horário de saída (RN15, RN22);
  - uma solicitação Pendente com o prazo vencido pode ser marcada como Expirada pelo passageiro ou pelo motorista dela (RN22);
  - ninguém mais muda a solicitação, e ninguém muda o passageiro ou a carona de uma solicitação que já existe.
- **Apagar:** ninguém apaga. O cancelamento muda o status, e o histórico fica.

#### `ride_request_pins` — PIN de embarque (dono: `passenger_id`)

- **Ver:** só o passageiro dono da solicitação vê o PIN dele (RN13). **O motorista nunca lê o PIN.**
- **Criar:** ninguém cria pelo app. O banco sorteia o PIN no momento em que o motorista aceita a solicitação.
- **Validar (RN14):** o motorista digita o PIN que ouviu do passageiro, e o banco responde só "certo" ou "errado". Se estiver certo, o próprio banco marca o embarque como validado na solicitação.
- **Mudar e apagar:** ninguém, pelo app.

#### `reviews` — avaliações (dono: `reviewer_id`)

- **Ver:** qualquer pessoa que entrou vê as avaliações, porque a nota média aparece na busca e no perfil (US04, RN20).
- **Criar:** cada pessoa avalia só em nome próprio, só em carona Concluída de que participou (como motorista ou como passageiro com reserva confirmada), só a sua contraparte naquela carona e só uma vez por pessoa avaliada (RN19).
- **Mudar e apagar:** ninguém. A avaliação, uma vez enviada, não muda (PRD §3: nem o Administrador altera notas).

#### `notifications` — notificações (dono: `user_id`, o destinatário)

- **Ver:** cada pessoa vê só as notificações enviadas para ela.
- **Criar:** só quem está envolvido na carona (o motorista ou um passageiro com solicitação nela), e só para outra pessoa envolvida na mesma carona. Ninguém manda notificação sobre carona de que não participa (decisão da equipe).
- **Mudar:** só o destinatário, e só para marcar como lida.
- **Apagar:** ninguém apaga pelo app (nenhuma história pede isso).

---

## 🗺️ 6. Mapa de Domínios e Rotas

> Índice inicial alinhado ao PRD. Novas rotas são consolidadas aqui à medida que as User Stories são especificadas e implementadas.

| Domínio | Rota | Guard | Dados (Service) | US Correspondente |
| :------ | :--- | :---- | :-------------- | :---------------- |
| `auth` | `/login` | `guestGuard` | `AuthService` | US01 |
| `auth` | `/register` | `guestGuard` | `AuthService` | US01 |
| `rides` | `/home` (busca e feed de caronas) | `authGuard` | `RideService`, `RideRequestService` | US03, US04, US05 |
| `rides` | `/rides/new` (ofertar carona; aviso inline caso não tenha veículo — CA10) | `authGuard` | `RideService` | US03 |
| `rides` | `/rides/:id` (detalhes da carona, com `rideDetailResolver`) | `authGuard` | `RideService`, `RideRequestService` | US04, US05, US09 |
| `rides` | `/rides` (aba Caronas: "Como passageiro" com PIN/cancelamentos e "Como motorista" com solicitações, PIN, iniciar/finalizar) | `authGuard` | `RideService`, `RideRequestService` | US03, US05 |
| `rides` | `/history` (histórico de caronas concluídas e canceladas) | `authGuard` | `RideService` | US03, US07 |
| `reviews` | `/rides/:id/review` (avaliação pós-viagem) | `authGuard` | `ReviewService` | US07 |
| `notifications` | `/notifications` (central de notificações) | `authGuard` | `NotificationService` | RN09, RN15, RN22 |
| `vehicles` | `/profile/vehicles` (gestão de veículos) | `authGuard` | `VehicleService` | US02 |
| `saved-routes` | `/saved-routes` (rotas salvas) | `authGuard` | `SavedRouteService` | US06 |
| `profile` | `/profile` (dados do usuário, nota média e menu) | `authGuard` | `UserService`, `ReviewService` | US01, US07 |
| `shared` | `/not-found` e `**` (página não encontrada) | Pública (sem guard) | — | US09 |

> `/history` e `/rides/:id/review` pertencem à US07 (`Draft`): as rotas ficam reservadas aqui e as telas serão especificadas quando a história virar `Ready`.

---

## 📅 7. Histórico

| Data | Versão | O que mudou |
| :--- | :----- | :---------- |
| 2026-10-10 | 1.0.0 | Versão inicial gerada via `/utf-architecture` cobrindo stack Angular 20+, Zoneless, Tailwind CSS, json-server / Supabase, modelos ER em Mermaid, testes e mapa de rotas. |
| 2026-10-29 | 1.1.0 | Revisão cruzada da Entrega 1: `vehicles.seats`; `ride_requests.expires_at` e status `expired`; entidade `notifications` e regra de expiração; `role` removido de `users` (Motorista derivado do veículo); nota média calculada; features `profile`, `reviews` e `notifications`; novas rotas (Caronas, histórico, embarque, avaliação, notificações). |
| 2026-12-01 | 1.2.0 | Entrega 3, troca do json-server pelo Supabase: dados pela REST do Supabase com o `HttpClient` e SDK só para login (§2, §2.1); `supabase/schema.sql` na estrutura (§3); `users` espelha `auth.users`; `phone` sai de `users`; PIN movido para `ride_request_pins`; coluna dona marcada no ER (§5.2); regras por linha em português (§5.4). |
| 2026-12-03 | 1.2.1 | Consolidação das rotas `/rides/:id` (com `rideDetailResolver`) e `/not-found` / `**` na seção §6 após implementação da US09 (#32). |
| 2026-12-03 | 1.2.2 | Atualização da seção §6 após implementação da US05 (#4): fluxo de solicitação em `/home` e `/rides/:id` via `RideRequestService`, e embarque/validação de PIN consolidados em `/rides` (sem rota `/rides/:id/boarding`). |
| 2026-12-03 | 1.2.3 | Registro da US10 (#36): detecção reativa de rede (`NetworkStatusService`), banner global (`OfflineBannerComponent`), aviso contextual (`OfflineNoticeComponent`), cache local escopado por `userId` (`OfflineCacheService`) e `dataGroups` `freshness` no `ngsw-config.json` (sem alterações em rotas ou entidades do banco). |

---

## 🛑 O que ainda **não** está neste documento

Detalhes específicos de implementação de telas (contratos de formulários, estados temporários de componentes, animações visuais particulares) **não pertencem a este documento**: nascem sob demanda no `spec.md` e `plan.md` de cada história no ciclo `/utf-issue`. Este documento estabelece exclusivamente os contratos, limites e convenções que governam o projeto como um todo.
