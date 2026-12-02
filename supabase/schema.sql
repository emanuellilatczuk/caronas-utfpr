-- =============================================================================
-- PassAí — schema do Supabase (Entrega 3)
--
-- Fonte da verdade: docs/architecture.md
--   §5.1 (tabelas e colunas), §5.2 (diagrama ER, coluna dona) e
--   §5.4 (regras por linha, em português).
--
-- Como rodar: cole o arquivo inteiro no SQL Editor do Supabase e execute.
-- O script é idempotente: pode ser executado de novo sem apagar dados.
--
-- Como ler: cada política (create policy) tem, logo acima, a frase do §5.4
-- que ela implementa. Leia a frase, leia a política, e confira se dizem o mesmo.
--
-- Camadas de proteção, da mais grossa para a mais fina:
--   1. GRANT/REVOKE  -> que operações (e que colunas) o papel pode tocar.
--   2. RLS (policy)  -> em quais LINHAS a operação vale.
--   3. Gatilhos      -> regras que dependem do valor ANTIGO da linha
--                       (transição de status, troca de placa), que a RLS não vê.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 0. Schema privado para funções auxiliares
--    Fica fora do schema "public", então a API REST não expõe estas funções.
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;


-- -----------------------------------------------------------------------------
-- 1. Tabelas (§5.1)
-- -----------------------------------------------------------------------------

-- users: espelho da conta do Supabase Auth. Dono: id.
create table if not exists public.users (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) > 0),
  email       text not null unique,
  gender      text not null check (gender in ('female', 'male', 'other')),
  avatar_url  text,
  created_at  timestamptz not null default now()
);

-- vehicles: veículos do motorista. Dono: user_id.
create table if not exists public.vehicles (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references public.users (id) on delete cascade,
  brand_model  text not null check (char_length(trim(brand_model)) > 0),
  color        text not null check (char_length(trim(color)) > 0),
  -- Placa já normalizada pelo app (sem hífen, maiúscula): antiga AAA0000 ou Mercosul AAA0A00.
  plate        text not null unique check (plate ~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$'),
  seats        int  not null check (seats between 1 and 6),
  created_at   timestamptz not null default now()
);

-- saved_routes: rotas salvas. Dono: user_id.
create table if not exists public.saved_routes (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references public.users (id) on delete cascade,
  name            text not null check (char_length(trim(name)) > 0),
  origin          text not null,
  destination     text not null,
  preferred_time  time not null,
  days_of_week    text[] not null check (cardinality(days_of_week) > 0),
  women_only      boolean not null default false,
  created_at      timestamptz not null default now()
);

-- rides: caronas. Dono: driver_id.
-- vehicle_id aceita nulo só para o histórico: se o motorista apagar um veículo
-- sem carona ativa (US02), as caronas antigas ficam, sem o veículo.
-- Para CRIAR carona o veículo é obrigatório (política rides_insert_own_driver).
create table if not exists public.rides (
  id               uuid primary key default gen_random_uuid(),
  driver_id        uuid not null default auth.uid() references public.users (id) on delete cascade,
  vehicle_id       uuid references public.vehicles (id) on delete set null,
  origin           text not null,
  destination      text not null,
  departure_time   timestamptz not null,
  total_seats      int  not null check (total_seats between 1 and 6),       -- RN07
  available_seats  int  not null check (available_seats >= 0),
  meeting_point    text not null,
  women_only       boolean not null default false,
  status           text not null default 'open'
                   check (status in ('open', 'in_progress', 'completed', 'cancelled')),
  created_at       timestamptz not null default now(),
  constraint rides_available_within_total check (available_seats <= total_seats)  -- RN12
);

-- ride_requests: solicitações de vaga. Dono: passenger_id (o motorista da carona também decide).
create table if not exists public.ride_requests (
  id                       uuid primary key default gen_random_uuid(),
  ride_id                  uuid not null references public.rides (id) on delete cascade,
  passenger_id             uuid not null default auth.uid() references public.users (id) on delete cascade,
  status                   text not null default 'pending'
                           check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'expired')),
  meeting_point_requested  text,
  expires_at               timestamptz not null,                             -- RN22 (calculado pelo service)
  created_at               timestamptz not null default now(),
  validated_at             timestamptz
);

-- Um passageiro tem no máximo uma solicitação viva (Pendente ou Confirmada) por carona.
create unique index if not exists ride_requests_one_active_per_passenger
  on public.ride_requests (ride_id, passenger_id)
  where status in ('pending', 'accepted');

-- ride_request_pins: PIN de embarque, fora da solicitação (§5.1). Dono: passenger_id.
create table if not exists public.ride_request_pins (
  request_id    uuid primary key references public.ride_requests (id) on delete cascade,
  passenger_id  uuid not null references public.users (id) on delete cascade,
  pin_code      char(4) not null check (pin_code ~ '^[0-9]{4}$'),            -- RN13
  created_at    timestamptz not null default now()
);

-- reviews: avaliações. Dono: reviewer_id.
create table if not exists public.reviews (
  id           uuid primary key default gen_random_uuid(),
  ride_id      uuid not null references public.rides (id) on delete cascade,
  reviewer_id  uuid not null default auth.uid() references public.users (id) on delete cascade,
  reviewed_id  uuid not null references public.users (id) on delete cascade,
  rating       int  not null check (rating between 1 and 5),                -- RN18
  comment      text,
  created_at   timestamptz not null default now(),
  constraint reviews_not_self check (reviewer_id <> reviewed_id),
  constraint reviews_once_per_person unique (ride_id, reviewer_id, reviewed_id)  -- RN19
);

-- notifications: notificações dentro do app. Dono: user_id (o destinatário).
create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users (id) on delete cascade,
  ride_id     uuid not null references public.rides (id) on delete cascade,
  type        text not null check (type in (
                'request_received', 'request_rejected', 'request_expired',
                'booking_cancelled', 'ride_cancelled')),
  message     text not null,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

-- Índices nas colunas usadas pelas regras (a RLS roda em toda leitura).
create index if not exists vehicles_user_id_idx         on public.vehicles (user_id);
create index if not exists saved_routes_user_id_idx     on public.saved_routes (user_id);
create index if not exists rides_driver_id_idx          on public.rides (driver_id);
create index if not exists rides_vehicle_id_idx         on public.rides (vehicle_id);
create index if not exists rides_status_idx             on public.rides (status);
create index if not exists ride_requests_ride_id_idx    on public.ride_requests (ride_id);
create index if not exists ride_requests_passenger_idx  on public.ride_requests (passenger_id);
create index if not exists reviews_reviewed_id_idx      on public.reviews (reviewed_id);
create index if not exists notifications_user_id_idx    on public.notifications (user_id);


-- -----------------------------------------------------------------------------
-- 2. Funções auxiliares das regras (schema private)
--
-- São "security definer": rodam com o dono das tabelas e por isso enxergam
-- as linhas sem passar pela RLS. Sem isso, a regra de rides consultaria
-- ride_requests, que consultaria rides... e o banco entraria em recursão.
-- Todas respondem só sim/não sobre o usuário logado (auth.uid()).
-- -----------------------------------------------------------------------------

-- A pessoa logada tem gênero feminino no perfil? (RN08)
create or replace function private.is_female()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.users u
    where u.id = auth.uid() and u.gender = 'female'
  );
$$;

-- O veículo é da pessoa logada? (RN04)
create or replace function private.owns_vehicle(p_vehicle_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.vehicles v
    where v.id = p_vehicle_id and v.user_id = auth.uid()
  );
$$;

-- A pessoa logada é a motorista da carona?
create or replace function private.is_ride_driver(p_ride_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.rides r
    where r.id = p_ride_id and r.driver_id = auth.uid()
  );
$$;

-- A pessoa está envolvida na carona? (motorista ou alguém que pediu vaga nela)
create or replace function private.is_ride_participant(p_ride_id uuid, p_user_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
           select 1 from public.rides r
           where r.id = p_ride_id and r.driver_id = p_user_id
         )
      or exists (
           select 1 from public.ride_requests rr
           where rr.ride_id = p_ride_id and rr.passenger_id = p_user_id
         );
$$;

-- A carona já tem ao menos um embarque validado por PIN? (RN14)
create or replace function private.has_validated_boarding(p_ride_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.ride_requests rr
    where rr.ride_id = p_ride_id
      and rr.status = 'accepted'
      and rr.validated_at is not null
  );
$$;

-- O veículo está em carona aberta ou em andamento? (RN05)
create or replace function private.vehicle_has_active_rides(p_vehicle_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.rides r
    where r.vehicle_id = p_vehicle_id and r.status in ('open', 'in_progress')
  );
$$;

-- A pessoa logada pode pedir vaga nesta carona? (RN08, RN12)
create or replace function private.can_request_ride(p_ride_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.rides r
    where r.id = p_ride_id
      and r.status = 'open'
      and r.available_seats > 0
      and r.departure_time > now()
      and r.driver_id <> auth.uid()
      and (not r.women_only or private.is_female())
  );
$$;

-- A pessoa logada pode avaliar p_reviewed_id nesta carona? (RN19)
-- Só em carona Concluída, só a contraparte: motorista avalia passageiro
-- confirmado; passageiro confirmado avalia o motorista.
create or replace function private.can_review(p_ride_id uuid, p_reviewed_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.rides r
    where r.id = p_ride_id
      and r.status = 'completed'
      and (
        (r.driver_id = auth.uid() and exists (
           select 1 from public.ride_requests rr
           where rr.ride_id = r.id and rr.passenger_id = p_reviewed_id and rr.status = 'accepted'))
        or
        (r.driver_id = p_reviewed_id and exists (
           select 1 from public.ride_requests rr
           where rr.ride_id = r.id and rr.passenger_id = auth.uid() and rr.status = 'accepted'))
      )
  );
$$;

revoke all on all functions in schema private from public, anon;
grant execute on function
  private.is_female(),
  private.owns_vehicle(uuid),
  private.is_ride_driver(uuid),
  private.is_ride_participant(uuid, uuid),
  private.has_validated_boarding(uuid),
  private.vehicle_has_active_rides(uuid),
  private.can_request_ride(uuid),
  private.can_review(uuid, uuid)
to authenticated;


-- -----------------------------------------------------------------------------
-- 3. Gatilhos
-- -----------------------------------------------------------------------------

-- 3.1 "O banco cria o perfil sozinho quando a conta nasce no Supabase Auth."
--     Nome e gênero vêm do metadado enviado no cadastro (AuthService.register).
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_name   text := nullif(trim(new.raw_user_meta_data ->> 'name'), '');
  v_gender text := new.raw_user_meta_data ->> 'gender';
begin
  insert into public.users (id, name, email, gender, avatar_url)
  values (
    new.id,
    coalesce(v_name, split_part(new.email, '@', 1)),
    new.email,
    case when v_gender in ('female', 'male', 'other') then v_gender else 'other' end,
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

-- 3.2 "O e-mail muda só pelo Auth." Quando muda lá, o perfil acompanha.
create or replace function private.handle_auth_user_email_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.users set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.handle_auth_user_email_change();

-- 3.3 RN05: não troca a placa nem apaga o veículo com carona aberta ou em andamento.
--     Fica em gatilho (e não na política) para o app receber a mensagem do PRD,
--     em vez de um "nada foi apagado" silencioso.
create or replace function private.guard_vehicle_with_active_rides()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (tg_op = 'DELETE' or new.plate is distinct from old.plate)
     and private.vehicle_has_active_rides(old.id) then
    raise exception 'Não é possível alterar ou remover este veículo pois ele possui caronas agendadas. Cancele as caronas vinculadas antes de prosseguir'
      using errcode = 'P0001';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists vehicles_guard_active_rides on public.vehicles;
create trigger vehicles_guard_active_rides
  before update of plate or delete on public.vehicles
  for each row execute function private.guard_vehicle_with_active_rides();

-- 3.4 Quem pode mudar o status de uma solicitação, e de qual para qual.
--     A RLS só enxerga a linha NOVA; para comparar com o status ANTIGO, gatilho.
--       - motorista: Pendente (no prazo) -> Confirmada ou Recusada
--       - passageiro: Pendente -> Cancelada, a qualquer momento (RN22)
--       - passageiro: Confirmada -> Cancelada, antes da saída (RN15)
--       - passageiro ou motorista: Pendente com prazo vencido -> Expirada (RN22)
--     Chamadas sem usuário (SQL Editor, rotina agendada futura) passam direto.
create or replace function private.guard_ride_request_transition()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_ride public.rides%rowtype;
begin
  if new.status = old.status or v_uid is null then
    return new;
  end if;

  select * into v_ride from public.rides where id = old.ride_id;

  if old.status = 'pending' and new.status in ('accepted', 'rejected')
     and v_uid = v_ride.driver_id and old.expires_at > now() then
    return new;
  elsif old.status = 'pending' and new.status = 'cancelled'
     and v_uid = old.passenger_id then
    return new;
  elsif old.status = 'accepted' and new.status = 'cancelled'
     and v_uid = old.passenger_id and v_ride.departure_time > now() then
    return new;
  elsif old.status = 'pending' and new.status = 'expired'
     and old.expires_at <= now() and v_uid in (old.passenger_id, v_ride.driver_id) then
    return new;
  end if;

  raise exception 'Mudança de status não permitida: % -> %', old.status, new.status
    using errcode = '42501';
end;
$$;

drop trigger if exists ride_requests_guard_transition on public.ride_requests;
create trigger ride_requests_guard_transition
  before update of status on public.ride_requests
  for each row execute function private.guard_ride_request_transition();

-- 3.5 Efeitos da mudança de status (RN12, RN13, RN15):
--       - Confirmada: o banco desconta 1 vaga e sorteia o PIN.
--         Se a vaga acabou, tudo é desfeito (ninguém fica com a "última vaga" em dobro).
--       - Confirmada -> Cancelada: o banco devolve 1 vaga.
create or replace function private.apply_ride_request_effects()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.status = 'pending' and new.status = 'accepted' then
    update public.rides
       set available_seats = available_seats - 1
     where id = new.ride_id
       and status = 'open'
       and available_seats > 0;

    if not found then
      raise exception 'Esta carona não possui mais vagas disponíveis'
        using errcode = 'P0001';
    end if;

    insert into public.ride_request_pins (request_id, passenger_id, pin_code)
    values (new.id, new.passenger_id, lpad(floor(random() * 10000)::int::text, 4, '0'))
    on conflict (request_id) do nothing;

  elsif old.status = 'accepted' and new.status = 'cancelled' then
    update public.rides
       set available_seats = least(available_seats + 1, total_seats)
     where id = new.ride_id;
  end if;

  return null;
end;
$$;

drop trigger if exists ride_requests_apply_effects on public.ride_requests;
create trigger ride_requests_apply_effects
  after update of status on public.ride_requests
  for each row
  when (old.status is distinct from new.status)
  execute function private.apply_ride_request_effects();

revoke all on function
  private.handle_new_auth_user(),
  private.handle_auth_user_email_change(),
  private.guard_vehicle_with_active_rides(),
  private.guard_ride_request_transition(),
  private.apply_ride_request_effects()
from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- 4. Validação do PIN (RN14) — chamada pelo app em POST /rest/v1/rpc/validate_boarding_pin
--    "O motorista digita o PIN que ouviu do passageiro, e o banco responde só
--     'certo' ou 'errado'. Se estiver certo, o próprio banco marca o embarque."
-- -----------------------------------------------------------------------------
create or replace function public.validate_boarding_pin(p_request_id uuid, p_pin text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_ok boolean;
begin
  if not exists (
    select 1
      from public.ride_requests rr
      join public.rides r on r.id = rr.ride_id
     where rr.id = p_request_id
       and rr.status = 'accepted'
       and r.driver_id = auth.uid()
  ) then
    raise exception 'Solicitação não encontrada' using errcode = '42501';
  end if;

  select exists (
    select 1 from public.ride_request_pins p
    where p.request_id = p_request_id and p.pin_code = p_pin
  ) into v_ok;

  if v_ok then
    update public.ride_requests
       set validated_at = coalesce(validated_at, now())
     where id = p_request_id;
  end if;

  return v_ok;
end;
$$;

revoke all on function public.validate_boarding_pin(uuid, text) from public, anon;
grant execute on function public.validate_boarding_pin(uuid, text) to authenticated;


-- -----------------------------------------------------------------------------
-- 5. Regras ligadas e permissões (§5.4)
--
-- "Toda tabela nasce com as regras ligadas."
-- "Visitante não vê nada."            -> anon não recebe GRANT nenhum.
-- "O que não está liberado está proibido." -> começa tudo revogado; libera só o listado.
-- -----------------------------------------------------------------------------
alter table public.users              enable row level security;
alter table public.vehicles           enable row level security;
alter table public.saved_routes       enable row level security;
alter table public.rides              enable row level security;
alter table public.ride_requests      enable row level security;
alter table public.ride_request_pins  enable row level security;
alter table public.reviews            enable row level security;
alter table public.notifications      enable row level security;

revoke all on
  public.users, public.vehicles, public.saved_routes, public.rides,
  public.ride_requests, public.ride_request_pins, public.reviews, public.notifications
from anon, authenticated;

-- Colunas que cada operação pode tocar. Onde a regra proíbe mexer numa coluna,
-- ela simplesmente não aparece no GRANT.
grant select                                  on public.users             to authenticated;
grant update (name, gender, avatar_url)       on public.users             to authenticated;  -- e-mail só pelo Auth

grant select, insert, update, delete          on public.vehicles          to authenticated;

grant select, insert, update, delete          on public.saved_routes      to authenticated;

grant select, insert                          on public.rides             to authenticated;
grant update (vehicle_id, origin, destination, departure_time,
              meeting_point, women_only, status)
                                              on public.rides             to authenticated;  -- vagas: só o banco

grant select, insert                          on public.ride_requests     to authenticated;
grant update (status)                         on public.ride_requests     to authenticated;  -- validated_at: só o banco

grant select                                  on public.ride_request_pins to authenticated;  -- PIN: ninguém cria/muda

grant select, insert                          on public.reviews           to authenticated;  -- avaliação não muda

grant select, insert                          on public.notifications     to authenticated;
grant update (read_at)                        on public.notifications     to authenticated;  -- só marcar como lida


-- ---------------------------------------------------------------- users ------

-- "Qualquer pessoa que entrou vê os perfis (nome, foto e gênero)."
drop policy if exists users_select_authenticated on public.users;
create policy users_select_authenticated on public.users
  for select to authenticated
  using (true);

-- "Cada pessoa muda só o próprio perfil, inclusive o gênero."
drop policy if exists users_update_own on public.users;
create policy users_update_own on public.users
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Criar: só o gatilho 3.1. Apagar: ninguém. (Sem política = proibido.)


-- ------------------------------------------------------------- vehicles ------

-- "Qualquer pessoa que entrou vê os veículos (a busca mostra modelo e cor)."
drop policy if exists vehicles_select_authenticated on public.vehicles;
create policy vehicles_select_authenticated on public.vehicles
  for select to authenticated
  using (true);

-- "Cada pessoa cadastra veículos só em seu próprio nome."
drop policy if exists vehicles_insert_own on public.vehicles;
create policy vehicles_insert_own on public.vehicles
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- "Só o dono muda o veículo dele." (troca de placa com carona ativa: gatilho 3.3)
drop policy if exists vehicles_update_own on public.vehicles;
create policy vehicles_update_own on public.vehicles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- "Só o dono apaga o veículo dele." (com carona ativa: gatilho 3.3)
drop policy if exists vehicles_delete_own on public.vehicles;
create policy vehicles_delete_own on public.vehicles
  for delete to authenticated
  using (user_id = (select auth.uid()));


-- --------------------------------------------------------- saved_routes ------

-- "Ver, criar, mudar e apagar: só o dono."
drop policy if exists saved_routes_select_own on public.saved_routes;
create policy saved_routes_select_own on public.saved_routes
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists saved_routes_insert_own on public.saved_routes;
create policy saved_routes_insert_own on public.saved_routes
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists saved_routes_update_own on public.saved_routes;
create policy saved_routes_update_own on public.saved_routes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists saved_routes_delete_own on public.saved_routes;
create policy saved_routes_delete_own on public.saved_routes
  for delete to authenticated
  using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------- rides ------

-- "Qualquer pessoa que entrou vê as caronas abertas. Em andamento, concluídas
--  ou canceladas: só o motorista e quem pediu vaga nelas."
-- "Elas por Elas só aparece para quem tem gênero feminino no perfil."
-- O motorista sempre vê as próprias caronas.
drop policy if exists rides_select_visible on public.rides;
create policy rides_select_visible on public.rides
  for select to authenticated
  using (
    driver_id = (select auth.uid())
    or (
      (status = 'open' or private.is_ride_participant(id, (select auth.uid())))
      and (not women_only or private.is_female())
    )
  );

-- "Só quem tem veículo publica carona, sempre em nome próprio e com um veículo
--  que seja seu (RN04). Só uma motorista com gênero feminino liga o Elas por Elas."
-- A carona nasce Aberta, com todas as vagas livres e saída no futuro (RN06).
drop policy if exists rides_insert_own_driver on public.rides;
create policy rides_insert_own_driver on public.rides
  for insert to authenticated
  with check (
    driver_id = (select auth.uid())
    and private.owns_vehicle(vehicle_id)
    and status = 'open'
    and available_seats = total_seats
    and departure_time > now()
    and (not women_only or private.is_female())
  );

-- "Só o motorista muda a carona dele (cancelar, iniciar, finalizar)."
-- Iniciar (in_progress) exige ao menos um PIN validado (RN14).
drop policy if exists rides_update_own_driver on public.rides;
create policy rides_update_own_driver on public.rides
  for update to authenticated
  using (driver_id = (select auth.uid()))
  with check (
    driver_id = (select auth.uid())
    and private.owns_vehicle(vehicle_id)
    and (not women_only or private.is_female())
    and (status <> 'in_progress' or private.has_validated_boarding(id))
  );

-- Apagar: ninguém apaga carona. (Sem política = proibido.)


-- -------------------------------------------------------- ride_requests ------

-- "O passageiro vê as próprias solicitações, e o motorista vê as das caronas dele."
drop policy if exists ride_requests_select_parties on public.ride_requests;
create policy ride_requests_select_parties on public.ride_requests
  for select to authenticated
  using (
    passenger_id = (select auth.uid())
    or private.is_ride_driver(ride_id)
  );

-- "Cada pessoa pede vaga só em nome próprio, só em carona aberta, com vaga
--  sobrando, que não seja a sua, e (Elas por Elas) só com gênero feminino.
--  Toda solicitação nasce Pendente."
drop policy if exists ride_requests_insert_own on public.ride_requests;
create policy ride_requests_insert_own on public.ride_requests
  for insert to authenticated
  with check (
    passenger_id = (select auth.uid())
    and status = 'pending'
    and validated_at is null
    and private.can_request_ride(ride_id)
  );

-- "Mudar: o motorista aceita ou recusa; o passageiro cancela; qualquer um dos
--  dois marca como Expirada a Pendente vencida." Quem pode o quê: gatilho 3.4.
drop policy if exists ride_requests_update_parties on public.ride_requests;
create policy ride_requests_update_parties on public.ride_requests
  for update to authenticated
  using (
    passenger_id = (select auth.uid())
    or private.is_ride_driver(ride_id)
  )
  with check (
    passenger_id = (select auth.uid())
    or private.is_ride_driver(ride_id)
  );

-- Apagar: ninguém. (Sem política = proibido.)


-- ---------------------------------------------------- ride_request_pins ------

-- "Só o passageiro dono da solicitação vê o PIN dele. O motorista nunca lê."
drop policy if exists ride_request_pins_select_own on public.ride_request_pins;
create policy ride_request_pins_select_own on public.ride_request_pins
  for select to authenticated
  using (passenger_id = (select auth.uid()));

-- Criar: só o gatilho 3.5. Mudar e apagar: ninguém. Validar: função da seção 4.


-- -------------------------------------------------------------- reviews ------

-- "Qualquer pessoa que entrou vê as avaliações (nota média na busca e no perfil)."
drop policy if exists reviews_select_authenticated on public.reviews;
create policy reviews_select_authenticated on public.reviews
  for select to authenticated
  using (true);

-- "Cada pessoa avalia só em nome próprio, só em carona Concluída de que
--  participou, só a sua contraparte e só uma vez." (uma vez: constraint unique)
drop policy if exists reviews_insert_participant on public.reviews;
create policy reviews_insert_participant on public.reviews
  for insert to authenticated
  with check (
    reviewer_id = (select auth.uid())
    and private.can_review(ride_id, reviewed_id)
  );

-- Mudar e apagar: ninguém. (Sem política = proibido.)


-- -------------------------------------------------------- notifications ------

-- "Cada pessoa vê só as notificações enviadas para ela."
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

-- "Só quem está envolvido na carona, e só para alguém envolvido na mesma carona."
drop policy if exists notifications_insert_participants on public.notifications;
create policy notifications_insert_participants on public.notifications
  for insert to authenticated
  with check (
    private.is_ride_participant(ride_id, (select auth.uid()))
    and private.is_ride_participant(ride_id, user_id)
  );

-- "Só o destinatário, e só para marcar como lida." (coluna: GRANT update (read_at))
drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Apagar: ninguém. (Sem política = proibido.)


-- -----------------------------------------------------------------------------
-- 6. Contas que já existiam no Auth antes deste script (US08) ganham perfil.
-- -----------------------------------------------------------------------------
insert into public.users (id, name, email, gender, avatar_url)
select
  au.id,
  coalesce(nullif(trim(au.raw_user_meta_data ->> 'name'), ''), split_part(au.email, '@', 1)),
  au.email,
  case when au.raw_user_meta_data ->> 'gender' in ('female', 'male', 'other')
       then au.raw_user_meta_data ->> 'gender' else 'other' end,
  au.raw_user_meta_data ->> 'avatar_url'
from auth.users au
where au.email is not null
on conflict (id) do nothing;
