create schema private;
create table public.countries(id int generated always as identity primary key, name text unique not null, currency text not null);
create table public.cities(id int generated always as identity primary key, country_id int not null references public.countries, name text not null, unique(country_id,name));
create table public.profiles(id uuid primary key references auth.users on delete restrict, username text not null, level int not null default 1, xp int not null default 0, created_at timestamptz not null default now());
create unique index on public.profiles(lower(username));
create table public.companies(id uuid primary key default gen_random_uuid(), name text not null, city_id int not null references public.cities, sector text not null, activity text not null,
  ownership text not null check(ownership in('publica','privada','estatal')), statute text not null check(statute in('tradicional','ejecutiva','accionistas','privada','familiar')),
  capital bigint not null default 0 check(capital>=0), is_demo boolean not null default false, founded_at timestamptz not null default now());
create unique index on public.companies(lower(name));
create table public.memberships(company_id uuid references public.companies, user_id uuid references public.profiles, position_code text not null check(position_code in('president','ceo','cfo','supervisor','empleado')), primary key(company_id,user_id));
create index on public.memberships(user_id);
-- Importes en centavos. Solo el banco central puede quedar negativo (= masa monetaria emitida).
create table public.accounts(id uuid primary key default gen_random_uuid(), user_id uuid unique references public.profiles, company_id uuid unique references public.companies,
  is_central boolean not null default false, balance bigint not null default 0,
  check(balance>=0 or is_central), check(num_nonnulls(user_id,company_id)=case when is_central then 0 else 1 end));
create unique index on public.accounts(is_central) where is_central;
insert into public.accounts(is_central) values(true);
create table public.ledger_tx(id uuid primary key default gen_random_uuid(), kind text not null, request_id uuid not null, created_by uuid not null references public.profiles, company_id uuid references public.companies, created_at timestamptz not null default now(), unique(created_by,request_id));
create table public.ledger_entries(id bigint generated always as identity primary key, tx_id uuid not null references public.ledger_tx, account_id uuid not null references public.accounts, amount bigint not null check(amount<>0));
create index on public.ledger_entries(account_id,id); create index on public.ledger_entries(tx_id);

create function private.balanced() returns trigger language plpgsql set search_path='' as $$ begin
  if (select sum(amount) from public.ledger_entries where tx_id=new.tx_id)<>0 then raise exception 'Asiento descuadrado'; end if; return null; end $$;
create constraint trigger balanced after insert on public.ledger_entries deferrable initially deferred for each row execute function private.balanced();

create function private.post(p_kind text,p_request uuid,p_user uuid,p_from uuid,p_to uuid,p_amount bigint,p_company uuid default null) returns void language plpgsql set search_path='' as $$
declare t uuid; begin
  if p_amount is null or p_amount<=0 or p_from=p_to then raise exception 'Operación no válida'; end if;
  perform 1 from public.accounts where id in(p_from,p_to) order by id for update;
  if exists(select 1 from public.accounts where id=p_from and not is_central and balance<p_amount) then raise exception 'Saldo insuficiente'; end if;
  insert into public.ledger_tx(kind,request_id,created_by,company_id) values(p_kind,p_request,p_user,p_company) returning id into t;
  update public.accounts set balance=balance-p_amount where id=p_from;
  update public.accounts set balance=balance+p_amount where id=p_to;
  insert into public.ledger_entries(tx_id,account_id,amount) values(t,p_from,-p_amount),(t,p_to,p_amount);
end $$;

create function private.new_user() returns trigger language plpgsql security definer set search_path='' as $$
declare n text:=new.raw_user_meta_data->>'username'; a uuid; begin
  if n is null or n!~'^[A-Za-z0-9_]{3,20}$' or exists(select 1 from public.profiles where lower(username)=lower(n)) then n:='jugador_'||left(replace(new.id::text,'-',''),12); end if;
  insert into public.profiles(id,username) values(new.id,n);
  insert into public.accounts(user_id) values(new.id) returning id into a;
  -- Capital inicial de 10.000 CVX, emitido y registrado
  perform private.post('capital_inicial',new.id,new.id,(select id from public.accounts where is_central),a,1000000);
  return new; end $$;
create trigger corvex_new_user after insert on auth.users for each row execute function private.new_user();

create function public.transfer_money(p_username text,p_amount bigint,p_request uuid) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); f uuid; d uuid; begin
  if me is null then raise exception 'Sesión requerida'; end if;
  select id into f from public.accounts where user_id=me for update;
  if exists(select 1 from public.ledger_tx where created_by=me and request_id=p_request) then return; end if;
  select a.id into d from public.accounts a join public.profiles p on p.id=a.user_id where lower(p.username)=lower(p_username);
  if d is null then raise exception 'Destinatario no encontrado'; end if;
  perform private.post('transferencia',p_request,me,f,d,p_amount); end $$;

create function public.create_company(p_name text,p_city int,p_sector text,p_activity text,p_ownership text,p_statute text,p_capital bigint,p_request uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); f uuid; d uuid; c uuid; begin
  if me is null then raise exception 'Sesión requerida'; end if;
  select id into f from public.accounts where user_id=me for update;
  select company_id into c from public.ledger_tx where created_by=me and request_id=p_request; if found then return c; end if;
  if (select level from public.profiles where id=me)<3 then raise exception 'Necesitas nivel 3'; end if;
  if p_capital is null or p_capital<5000000 then raise exception 'Capital mínimo: 50.000 CVX'; end if;
  if p_ownership is null or p_ownership not in('publica','privada') then raise exception 'Tipo de propiedad no permitido'; end if;
  if length(trim(p_name)) not between 3 and 60 or trim(p_sector)='' or trim(p_activity)='' then raise exception 'Datos no válidos'; end if;
  insert into public.companies(name,city_id,sector,activity,ownership,statute,capital) values(trim(p_name),p_city,p_sector,p_activity,p_ownership,p_statute,p_capital) returning id into c;
  insert into public.accounts(company_id) values(c) returning id into d;
  perform private.post('aporte_fundacional',p_request,me,f,d,p_capital,c);
  insert into public.memberships values(c,me,'president');
  return c; end $$;

create function public.join_company(p_company uuid,p_position text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); begin
  if me is null then raise exception 'Sesión requerida'; end if;
  perform 1 from public.profiles where id=me for update;
  if exists(select 1 from public.memberships where user_id=me) then raise exception 'Ya perteneces a una empresa'; end if;
  if p_position is null or p_position not in('empleado','supervisor') then raise exception 'Cargo no disponible'; end if;
  insert into public.memberships values(p_company,me,p_position); end $$;

create function public.world_seconds() returns bigint language sql stable set search_path='' as $$ select extract(epoch from now()-timestamptz '2026-01-01 00:00+00')::bigint $$;

-- RLS: los clientes solo leen; toda escritura pasa por las funciones.
do $$ declare t text; begin foreach t in array array['countries','cities','profiles','companies','memberships','accounts','ledger_tx','ledger_entries'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant select on public.%I to authenticated',t); end loop; end $$;
create policy r on public.countries for select to authenticated using(true);
create policy r on public.cities for select to authenticated using(true);
create policy r on public.companies for select to authenticated using(true);
create policy r on public.memberships for select to authenticated using(true);
-- Nombre y nivel son públicos entre jugadores; el correo vive solo en auth.users.
create policy r on public.profiles for select to authenticated using(true);
create policy r on public.accounts for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.memberships m where m.company_id=accounts.company_id and m.user_id=(select auth.uid()) and m.position_code in('president','ceo','cfo')));
create policy r on public.ledger_entries for select to authenticated using(exists(select 1 from public.accounts a where a.id=account_id));
create policy r on public.ledger_tx for select to authenticated using(created_by=(select auth.uid()) or exists(select 1 from public.ledger_entries e where e.tx_id=ledger_tx.id));
revoke execute on function public.transfer_money, public.create_company, public.join_company, public.world_seconds from public, anon;
grant execute on function public.transfer_money, public.create_company, public.join_company, public.world_seconds to authenticated;
alter publication supabase_realtime add table public.accounts;
