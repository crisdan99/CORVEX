alter table public.memberships drop constraint memberships_position_code_check;
alter table public.memberships add constraint memberships_position_code_check check(position_code in('president','vicepresident','ceo','cfo','coo','cto','comercial','director','junta','gerente','supervisor','empleado'));
create table public.proposals(id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies, created_by uuid not null references public.profiles,
  kind text not null check(kind in('cargo','estatutos')), target_id uuid references public.profiles, value text not null, needed int not null,
  status text not null default 'abierta' check(status in('abierta','aprobada','rechazada','vencida')), created_at timestamptz not null default now(), closes_at timestamptz not null default now()+interval '3 days');
create unique index on public.proposals(company_id) where status='abierta';
create table public.votes(proposal_id uuid references public.proposals, user_id uuid references public.profiles, approve boolean, primary key(proposal_id,user_id));

create function public.create_proposal(p_company uuid,p_kind text,p_value text,p_username text default null) returns uuid language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); t uuid; p uuid; n int; begin
  perform 1 from public.companies where id=p_company for update;
  if not exists(select 1 from public.memberships where company_id=p_company and user_id=me and position_code in('president','vicepresident','junta')) then raise exception 'Solo la junta puede proponer'; end if;
  if p_kind='cargo' then
    select m.user_id into t from public.memberships m join public.profiles u on u.id=m.user_id where m.company_id=p_company and lower(u.username)=lower(p_username) and m.position_code<>'president';
    if t is null or p_value is null or p_value='president' then raise exception 'Integrante o cargo no válido'; end if;
  elsif p_kind<>'estatutos' or p_value is null or p_value not in('tradicional','ejecutiva','accionistas','privada','familiar') then raise exception 'Propuesta no válida'; end if;
  update public.proposals set status='vencida' where company_id=p_company and status='abierta' and closes_at<=now();
  select count(*) into n from public.memberships where company_id=p_company and position_code in('president','vicepresident','junta');
  -- Cargos: mayoría simple. Estatutos: dos tercios.
  insert into public.proposals(company_id,created_by,kind,target_id,value,needed) values(p_company,me,p_kind,t,p_value,case when p_kind='estatutos' then ceil(n*2/3.0) else n/2+1 end) returning id into p;
  insert into public.votes(proposal_id,user_id) select p,user_id from public.memberships where company_id=p_company and position_code in('president','vicepresident','junta');
  return p; end $$;

create function public.vote_proposal(p_id uuid,p_approve boolean) returns text language plpgsql security definer set search_path='' as $$
declare r public.proposals; y int; n int; total int; s text:='abierta'; begin
  select * into r from public.proposals where id=p_id for update;
  if r.status is distinct from 'abierta' or r.closes_at<=now() then raise exception 'Votación cerrada'; end if;
  update public.votes set approve=p_approve where proposal_id=p_id and user_id=auth.uid() and approve is null;
  if not found or p_approve is null then raise exception 'No puedes votar o ya votaste'; end if;
  select count(*) filter(where approve), count(*) filter(where not approve), count(*) into y,n,total from public.votes where proposal_id=p_id;
  if y>=r.needed then s:='aprobada';
    if r.kind='estatutos' then update public.companies set statute=r.value where id=r.company_id;
    else update public.memberships set position_code=r.value where company_id=r.company_id and user_id=r.target_id; end if;
  elsif n>total-r.needed then s:='rechazada'; end if;
  update public.proposals set status=s where id=p_id; return s; end $$;

alter table public.proposals enable row level security; alter table public.votes enable row level security;
revoke all on public.proposals, public.votes from anon, authenticated; grant select on public.proposals, public.votes to authenticated;
create policy r on public.proposals for select to authenticated using(exists(select 1 from public.memberships m where m.company_id=proposals.company_id and m.user_id=(select auth.uid())));
create policy r on public.votes for select to authenticated using(exists(select 1 from public.proposals p where p.id=proposal_id));
revoke execute on function public.create_proposal, public.vote_proposal from public, anon;
grant execute on function public.create_proposal, public.vote_proposal to authenticated;
