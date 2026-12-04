# Índice de specs

| Issue | Spec | Estado | Observação |
| ----- | ---- | ------ | ---------- |
| #1 | [Cadastro e Autenticação](1-cadastro-autenticacao/spec.md) | Implementada | US01 completa com TDD e design tokens |
| #23 | [Autenticação Real com Supabase](23-autenticacao-supabase/spec.md) | Implementada | US08 completa com TDD, guards assíncronos e interceptors JWT/401 |
| #2 | [Gerenciamento de Veículos do Motorista](2-gerenciamento-veiculos/spec.md) | Implementada | US02 completa com TDD, normalização/validação de placa e bloqueio por caronas ativas |
| #9 | [Publicação e Gerenciamento de Ofertas de Carona](9-publicacao-gerenciamento-caronas/spec.md) | Implementada | US03 completa com TDD, validadores, Modo Elas por Elas, listagem por status, histórico e cancelamento com notificações |
| #32 | [Detalhe de Carona e Página Não Encontrada](32-detalhe-carona-not-found/spec.md) | Implementada | US09 completa com TDD, `rideDetailResolver` com proteção RN08/RN11, tela `/rides/:id` com retry e página `/not-found` pública |
| #4 | [Solicitação, Confirmação e Validação de Embarque via PIN](4-solicitacao-confirmacao-pin/spec.md) | Implementada | US05 completa com TDD, `RideRequestService`, expiração RN22, PIN via RPC, transições `in_progress`/`completed` e fluxo em `/home`, `/rides/:id` e `/rides` |
| #36 | [Aviso de Modo Offline e Indisponibilidade de Ações sem Rede](36-aviso-offline/spec.md) | Implementada | US10 completa com TDD, `NetworkStatusService`, `OfflineBannerComponent`, `OfflineNoticeComponent`, `OfflineCacheService`, `dataGroups` `freshness` no `ngsw-config.json` e bloqueio de ações offline |
