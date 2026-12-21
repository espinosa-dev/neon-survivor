-- Optional hosted-panel operation: apply after the neon_private.admin_readers schema.
-- This definition grants no one editor membership and does not change any balance.
begin;

create table if not exists neon_private.admin_neon_editors (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table neon_private.admin_neon_editors enable row level security;
revoke all on table neon_private.admin_neon_editors from public, anon, authenticated;

create table if not exists neon_private.admin_neon_audit (
  admin_user_id uuid not null,
  request_id uuid not null,
  pilot_user_id uuid not null,
  pilot_name text not null,
  lookup_name text not null,
  before_neons bigint not null check (before_neons >= 0),
  after_neons bigint not null check (after_neons between 0 and 1000000000),
  reason text not null check (char_length(reason) between 5 and 180),
  changed_at timestamptz not null default pg_catalog.clock_timestamp(),
  primary key (admin_user_id, request_id),
  check (before_neons <> after_neons)
);
-- The audit deliberately holds stable IDs even if an account is later removed.
alter table neon_private.admin_neon_audit enable row level security;
revoke all on table neon_private.admin_neon_audit from public, anon, authenticated;

create or replace function public.neon_admin_can_edit_neons()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'true'
    and exists (
      select 1
      from neon_private.admin_readers as r
      join neon_private.admin_neon_editors as e using (user_id)
      where r.user_id = auth.uid()
    );
$$;

create or replace function public.neon_admin_get_neons(p_pilot text)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  needle text := pg_catalog.lower(pg_catalog.btrim(p_pilot));
  wanted uuid[];
  answer jsonb;
begin
  if not public.neon_admin_can_edit_neons() then
    raise exception using errcode = '42501', message = 'Edición de neones no autorizada.';
  end if;
  if needle is null or pg_catalog.char_length(needle) not between 2 and 24
     or needle ~ '[[:cntrl:]]' then
    raise exception using errcode = '22023', message = 'Nombre de piloto no válido.';
  end if;
  select array(
    select p.user_id from neon_private.pilots p
    where pg_catalog.lower(p.display_name) = needle
    order by p.user_id limit 2
  ) into wanted;
  if pg_catalog.cardinality(wanted) = 0 then
    raise exception using errcode = 'PT404', message = 'No se encontró ese piloto.';
  elsif pg_catalog.cardinality(wanted) > 1 then
    raise exception using errcode = 'PT409', message = 'Hay más de un piloto con ese nombre.';
  end if;
  select pg_catalog.jsonb_build_object('pilot',p.display_name,'neons',p.neons)
    into strict answer from neon_private.pilots p where p.user_id = wanted[1];
  return answer;
end;
$$;

create or replace function public.neon_admin_set_neons(
  p_pilot text, p_expected bigint, p_new bigint, p_reason text, p_request uuid
)
returns jsonb
language plpgsql volatile security definer
set search_path = ''
set lock_timeout = '2s'
as $$
declare
  actor uuid := auth.uid();
  needle text := pg_catalog.lower(pg_catalog.btrim(p_pilot));
  explanation text := pg_catalog.btrim(p_reason);
  wanted uuid[];
  current_name text;
  current_neons bigint;
  prior neon_private.admin_neon_audit%rowtype;
begin
  if not public.neon_admin_can_edit_neons() then
    raise exception using errcode = '42501', message = 'Edición de neones no autorizada.';
  end if;
  -- Hold both grants for this short transaction so concurrent revocation is ordered.
  perform 1 from neon_private.admin_readers r
    join neon_private.admin_neon_editors e using (user_id)
    where r.user_id = actor for key share of r,e;
  if not found then
    raise exception using errcode = '42501', message = 'Edición de neones no autorizada.';
  end if;
  if needle is null or pg_catalog.char_length(needle) not between 2 and 24
     or needle ~ '[[:cntrl:]]' or p_request is null
     or p_expected is null or p_expected < 0
     or p_new is null or p_new not between 0 and 1000000000
     or p_expected = p_new or explanation is null
     or pg_catalog.char_length(explanation) not between 5 and 180
     or explanation ~ '[[:cntrl:]]' then
    raise exception using errcode = '22023', message = 'Indica un piloto, un saldo nuevo válido y un motivo de 5 a 180 caracteres.';
  end if;

  -- Serialize identical request IDs before reading their immutable receipt.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text || ':' || p_request::text,0));
  select a.* into prior from neon_private.admin_neon_audit a
    where a.admin_user_id = actor and a.request_id = p_request;
  if found then
    if prior.lookup_name <> needle or prior.before_neons <> p_expected
       or prior.after_neons <> p_new or prior.reason <> explanation then
      raise exception using errcode = 'PT409', message = 'Este identificador ya pertenece a otro cambio.';
    end if;
    return pg_catalog.jsonb_build_object('pilot',prior.pilot_name,
      'before',prior.before_neons,'after',prior.after_neons,'replayed',true);
  end if;

  -- Resolve non-unique legacy names within a bounded write lock; a new account
  -- cannot introduce a duplicate between exact lookup and the compare-and-set.
  lock table neon_private.pilots in exclusive mode nowait;
  select array(
    select p.user_id from neon_private.pilots p
    where pg_catalog.lower(p.display_name) = needle
    order by p.user_id limit 2
  ) into wanted;
  if pg_catalog.cardinality(wanted) = 0 then
    raise exception using errcode = 'PT404', message = 'No se encontró ese piloto.';
  elsif pg_catalog.cardinality(wanted) > 1 then
    raise exception using errcode = 'PT409', message = 'Hay más de un piloto con ese nombre.';
  end if;
  select p.display_name,p.neons into strict current_name,current_neons
    from neon_private.pilots p where p.user_id = wanted[1] for update;
  if current_neons <> p_expected then
    raise exception using errcode = 'PT409', message = 'El saldo cambió. Vuelve a consultarlo antes de editar.';
  end if;
  update neon_private.pilots p set neons = p_new
    where p.user_id = wanted[1] and p.neons = p_expected;
  if not found then
    raise exception using errcode = 'PT409', message = 'El saldo cambió. Vuelve a consultarlo antes de editar.';
  end if;

  insert into neon_private.admin_neon_audit
    (admin_user_id,request_id,pilot_user_id,pilot_name,lookup_name,before_neons,after_neons,reason)
    values (actor,p_request,wanted[1],current_name,needle,p_expected,p_new,explanation);
  return pg_catalog.jsonb_build_object('pilot',current_name,
    'before',p_expected,'after',p_new,'replayed',false);
end;
$$;

revoke all on function public.neon_admin_can_edit_neons() from public, anon, authenticated;
revoke all on function public.neon_admin_get_neons(text) from public, anon, authenticated;
revoke all on function public.neon_admin_set_neons(text,bigint,bigint,text,uuid) from public, anon, authenticated;
grant execute on function public.neon_admin_can_edit_neons() to authenticated;
grant execute on function public.neon_admin_get_neons(text) to authenticated;
grant execute on function public.neon_admin_set_neons(text,bigint,bigint,text,uuid) to authenticated;

commit;