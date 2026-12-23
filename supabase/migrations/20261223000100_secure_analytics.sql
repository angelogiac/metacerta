begin;

-- Não deixar assinaturas anteriores acessíveis pela Data API.
drop function public.record_visit(uuid,jsonb);
drop function public.record_conversion(uuid,uuid);

-- NULL identifica visitas antigas, sem prova. Continuam no agregado.
alter table metacerta_private.visits add column binding_hash text;

create table metacerta_private.analytics_limits (
  bucket text primary key,
  started_at timestamptz not null,
  hits integer not null
);
create index analytics_limits_expiry on metacerta_private.analytics_limits(started_at);
alter table metacerta_private.analytics_limits enable row level security;
revoke all on metacerta_private.analytics_limits from public, anon, authenticated, service_role;

-- Um único incremento condicional e atômico por janela, inclusive com concorrência.
create function metacerta_private.take_slot(p_bucket text, p_limit integer)
returns boolean language plpgsql set search_path = '' as $$
declare
  current_minute timestamptz := date_trunc('minute', statement_timestamp());
begin
  insert into metacerta_private.analytics_limits as l (bucket, started_at, hits)
  values (p_bucket, current_minute, 1)
  on conflict (bucket) do update set
    started_at = excluded.started_at,
    hits = case when l.started_at < excluded.started_at then 1 else l.hits + 1 end
  where l.started_at < excluded.started_at
     or (l.started_at = excluded.started_at and l.hits < p_limit);
  return found;
end;
$$;

create function metacerta_private.allow_event(p_kind text, p_origin text, p_limit integer)
returns boolean language plpgsql set search_path = '' as $$
begin
  if p_origin is null or p_origin !~ '^[0-9a-f]{64}$' then return false; end if;
  -- Limpeza oportunista, sem cron. Sem tráfego, as linhas antigas ficam inativas.
  delete from metacerta_private.analytics_limits where bucket in (
    select bucket from metacerta_private.analytics_limits
    where started_at < statement_timestamp() - interval '5 minutes'
    order by started_at limit 100 for update skip locked
  );
  -- Não criar novos contadores após atingir o teto. Uma origem bloqueada
  -- também não deve consumir a cota de outras origens.
  if exists (
    select 1 from metacerta_private.analytics_limits
    where bucket = p_kind and started_at = date_trunc('minute', statement_timestamp()) and hits >= 240
  ) then return false; end if;
  if not metacerta_private.take_slot(p_kind || ':' || p_origin, p_limit) then return false; end if;
  return metacerta_private.take_slot(p_kind, 240);
end;
$$;

create function public.record_visit(p_visit uuid, p_utms jsonb, p_binding text, p_origin text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  field text;
  val text;
begin
  if p_visit is null or p_visit::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab]'
     or p_binding is null or p_binding !~ '^[0-9a-f]{64}$'
     or jsonb_typeof(p_utms) is distinct from 'object'
     or octet_length(p_utms::text) > 4096 then
    raise exception 'Invalid visit' using errcode = '22023';
  end if;

  for field, val in select * from jsonb_each_text(p_utms) loop
    if field not in ('utm_source','utm_medium','utm_campaign','utm_content','utm_term')
       or jsonb_typeof(p_utms -> field) <> 'string'
       or val !~ '^[[:alnum:]][[:alnum:] ._&+-]{0,99}$'
       or val <> btrim(val) or val like '%  %'
       or length(regexp_replace(val, '[^0-9]', '', 'g')) >= 9
       or val ~* '^(bearer |sk[-_]|gh[pousr]_|eyJ)' then
      raise exception 'Invalid campaign' using errcode = '22023';
    end if;
  end loop;

  if not metacerta_private.allow_event('visit', p_origin, 12) then return false; end if;
  insert into metacerta_private.visits
    (id, binding_hash, utm_source, utm_medium, utm_campaign, utm_content, utm_term)
  values (p_visit, p_binding, p_utms->>'utm_source', p_utms->>'utm_medium',
          p_utms->>'utm_campaign', p_utms->>'utm_content', p_utms->>'utm_term')
  on conflict (id) do nothing;
  return found or exists (
    select 1 from metacerta_private.visits v where v.id = p_visit and v.binding_hash = p_binding
  );
end;
$$;

create function public.record_conversion(
  p_goal uuid, p_visit uuid, p_owner uuid, p_binding text, p_origin text
) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_binding is null or p_binding !~ '^[0-9a-f]{64}$' or p_owner is null then return false; end if;
  if not metacerta_private.allow_event('conversion', p_origin, 30) then return false; end if;

  -- NULL permite repetir somente quando a visita ainda não chegou.
  if not exists (select 1 from metacerta_private.visits where id = p_visit) then return null; end if;

  -- p_owner vem da linha salva sob RLS. O cliente administrativo não possui auth.uid().
  perform 1 from public.goals g join metacerta_private.visits v on v.id = p_visit
  where g.id = p_goal and g.user_id = p_owner and v.binding_hash = p_binding
  for share of g, v;
  if not found then return false; end if;

  insert into metacerta_private.conversions (goal_id, visit_id) values (p_goal, p_visit)
  on conflict (goal_id) do nothing;
  return found or exists (
    select 1 from metacerta_private.conversions c where c.goal_id = p_goal and c.visit_id = p_visit
  );
end;
$$;

revoke all on function metacerta_private.take_slot(text,integer),
  metacerta_private.allow_event(text,text,integer),
  public.record_visit(uuid,jsonb,text,text),
  public.record_conversion(uuid,uuid,uuid,text,text)
  from public, anon, authenticated, service_role;
grant execute on function public.record_visit(uuid,jsonb,text,text),
  public.record_conversion(uuid,uuid,uuid,text,text) to service_role;

commit;
