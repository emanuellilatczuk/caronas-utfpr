<Parecer de Código — Tarefa 6>
**Veredito:** APONTAMENTOS

## Apontamentos (bloqueiam)
1. **Acoplamento do componente a `HttpErrorResponse` (`@angular/common/http`)** — `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.ts:1,77-81`
   Regra violada: `docs/architecture.md` §2.1 ("Camada de Dados — Regras Estruturais", itens *Componente não fala com o servidor* e *Isolamento da troca de dados (E2 → E3)*: "A substituição do `HttpClient`/json-server pelo cliente Supabase é restrita e encapsulada nos arquivos de Service. A interface pública, métodos e Signals consumidos pelos componentes permanecem idênticos.").
   Prejuízo concreto: O `RideFormComponent` importa `HttpErrorResponse` e inspeciona `error instanceof HttpErrorResponse` e `error.status === 401` diretamente no `catch`. Quando a persistência do `RideService` for migrada do `HttpClient`/json-server para o Supabase na Entrega 3, os erros lançados pelo Service deixarão de ser `HttpErrorResponse`, quebrando silenciosamente o desvio de sessão expirada (401) e a filtragem de erros técnicos no componente — exigindo alteração na camada de UI durante a troca de provedor de dados. A tradução/classificação de erros de transporte HTTP (ex.: erro de sessão expirada vs. falha genérica de publicação) deve ficar encapsulada no `RideService` (ou em um erro de domínio em `core/`).

## Sugestões (não bloqueiam)
- Em `apps/web/src/app/features/rides/pages/ride-form/ride-form.component.spec.ts:204-211` (linhas do diff), o helper local `setField` duplica exatamente a função `setInputValue` já existente no primeiro `describe` (`ride-form.component.spec.ts:100-107`). Vale extrair um helper único no arquivo de teste para evitar duplicação.
- No teste de CA13 (`ride-form.component.spec.ts:147-235` do diff), além de verificar `logoutMock`, `router.navigate(['/login'])` e ausência de `navigateByUrl('/rides')`, vale também asserir que `[data-testid="submit-error"]` não é exibido em caso de 401, caso esse comportamento faça parte da intenção do desvio para `401` em `onSubmit()`.

## Observações fora do escopo deste diff
- Nenhuma observação fora do escopo identificada neste diff.
</Parecer de Código — Tarefa 6>