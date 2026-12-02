<Parecer de Código — Tarefa 1>

> ⚠️ Revisão feita na **mesma sessão** que implementou (o harness não despacha subagentes), por decisão explícita da usuária. Não é revisão independente nos termos da §7.

**Veredito:** APROVADO

**Diff analisado:** `git diff caced4fb0dd3578a226725b6fe75f6206673ce07`

**Conferência contra `docs/architecture.md`:**
- Local correto: `core/validators/`, ao lado de `auth.validators.ts` e `vehicle.validators.ts` (§3.2).
- Padrão de *factory* `ValidatorFn` igual ao de `vehicle.validators.ts`; valores vazios ficam a cargo do `Validators.required`.
- Nomes de campo do grupo (`vehicle_id`, `total_seats`) seguem o glossário técnico de `rides` (§5.1).
- Funções puras, sem `inject()`/HTTP; o relógio é injetável (`now`), então os testes são determinísticos.

**Bloqueantes:** nenhum.

**Sugestões (não bloqueantes):**
1. `futureDateTime` devolve `pastDateTime` também para string inválida; uma chave própria (`invalidDateTime`) deixaria a mensagem mais precisa. Na prática, o `input type="datetime-local"` não produz string inválida.
2. Ambiente: a suíte completa não compila porque `@supabase/supabase-js` não está instalado (`npm install` resolve). Não tem relação com esta tarefa.
