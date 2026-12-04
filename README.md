# PassAí

O PassAí é uma plataforma de caronas colaborativas desenvolvida para conectar estudantes e servidores da UTFPR que compartilham trajetos e horários semelhantes. A solução busca oferecer uma alternativa mais prática, econômica e segura para os deslocamentos da comunidade acadêmica, permitindo cadastrar rotas recorrentes, encontrar caronas compatíveis e realizar reservas antecipadamente. O projeto também conta com recursos voltados à segurança dos usuários, como o Modo **Elas por Elas**, destinado à viagens exclusivas entre mulheres, e a validação de embarque por código PIN.

## Autores

- Emanuelli Fiuza Latczuk - [emanuellilatczuk](https://github.com/emanuellilatczuk)
- Leonardo Correa Padilha - [leonardocpadilha](https://github.com/leonardocpadilha)

## Documentação Técnica

- [PRD](docs/prd.md) · [Architecture/SSD](docs/architecture.md) · [Checklist](docs/checklist.md)
- **Protótipo (Stitch):** [Link do Protótipo no Stitch](https://stitch.google.com/preview/7057279136565611126?node-id=069440b5e4e9464a9fedad673abb25bf)

## Stack

- **Frontend:** Angular
- **Framework CSS:** Tailwind CSS
- **Testes:** Vitest
- **Dados:** json-server (MVP/E2) → Supabase

## Em produção

- **APlicação Web (PWA):** [Passaí](https://passai-tlcz.onrender.com/)

## Instruções de Execução

### Pré-requisitos

- Node.js e npm instalados na máquina.

### Passo a passo (executar na raiz do repositório)

1. **Clonar o repositório e acessar a branch `develop`:**

       git clone <url-do-repositorio>
       cd caronas-utfpr
       git switch develop

2. **Instalar as dependências:**

       npm install

3. **Iniciar a aplicação Angular:**

       npm start

   Acesse `http://localhost:4200` no navegador.

4. **Executar a suíte de testes e o linter (em outro terminal):**

       npm test
       npm run lint

   *(No Vitest, pressione `q` para encerrar o modo de observação após a execução dos testes.)*

## Telas da Aplicação

### Autenticação (Login e Cadastro)
| Desktop | Mobile |
| :---: | :---: |
| ![Tela de Login - Desktop](docs/screenshots/login-desktop.png) | ![Tela de Login - Mobile](docs/screenshots/login-mobile.png) |

| Desktop | Mobile |
| :---: | :---: |
| ![Tela de Cadastro - Desktop](docs/screenshots/register-desktop.png) | ![Tela de Cadastro - Mobile](docs/screenshots/register-mobile.png) |

### Busca de Caronas (Home)
| Desktop | Mobile |
| :---: | :---: |
| ![Busca de Caronas (Home) - Desktop](docs/screenshots/home-desktop.png) | ![Busca de Caronas (Home) - Mobile](docs/screenshots/home-mobile.png) |

### Oferecer Caronas
| Desktop | Mobile |
| :---: | :---: |
| ![Oferecer Caronas - Desktop](docs/screenshots/new-ride-desktop.png) | ![Oferecer Caronas - Mobile](docs/screenshots/new-ride-mobile.png) |

### Caronas
| Desktop | Mobile |
| :---: | :---: |
| ![Caronas - Desktop](docs/screenshots/rides-desktop.png) | ![Caronas - Mobile](docs/screenshots/rides-mobile.png) |

### Perfil
| Desktop | Mobile |
| :---: | :---: |
| ![Perfil - Desktop](docs/screenshots/profile-desktop.png) | ![Perfil - Mobile](docs/screenshots/profile-mobile.png) |

### Rotas Salvas
| Desktop | Mobile |
| :---: | :---: |
| ![Rotas Salvas - Desktop](docs/screenshots/saved-routes-desktop.png) | ![Rotas Salvas - Mobile](docs/screenshots/saved-routes-mobile.png) |

### Cadastrar Veículo
| Desktop | Mobile |
| :---: | :---: |
| ![Cadastrar Veículo - Desktop](docs/screenshots/vehicles-desktop.png) | ![Cadastrar Veículo - Mobile](docs/screenshots/vehicles-mobile.png) |
