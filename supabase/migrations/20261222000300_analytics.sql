begin;

-- A origem é imutável. O servidor do banco fornece os horários.
create function public.record_visit(p_visit uuid, p_utms jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  field text;
  val text;
begin
  if p_visit is null or p_visit::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab]'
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

  insert into metacerta_private.visits
    (id, utm_source, utm_medium, utm_campaign, utm_content, utm_term)
  values (p_visit, p_utms->>'utm_source', p_utms->>'utm_medium',
          p_utms->>'utm_campaign', p_utms->>'utm_content', p_utms->>'utm_term')
  on conflict (id) do nothing;
end;
$$;

create function public.record_conversion(p_goal uuid, p_visit uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  insert into metacerta_private.conversions (goal_id, visit_id)
  select g.id, v.id
  from public.goals g
  join metacerta_private.visits v on v.id = p_visit
  where g.id = p_goal and g.user_id = auth.uid()
  on conflict (goal_id) do nothing;

  return found or exists (
    select 1 from metacerta_private.conversions c
    join public.goals g on g.id = c.goal_id
    where c.goal_id = p_goal and c.visit_id = p_visit and g.user_id = auth.uid()
  );
end;
$$;

create function public.analytics_summary()
returns table (channel text, visits bigint, converted bigint, goals bigint)
language sql stable security definer set search_path = '' as $$
  with sessions as (
    select v.id,
      case
        when coalesce(v.utm_source,v.utm_medium,v.utm_campaign,v.utm_content,v.utm_term) is null then 'Direto'
        when lower(v.utm_source) = 'instagram' then 'Instagram'
        when lower(v.utm_source) = 'google' then 'Google'
        when lower(v.utm_source) = 'whatsapp' then 'WhatsApp'
        else 'Outros'
      end as source,
      count(c.goal_id) as attributed
    from metacerta_private.visits v
    left join metacerta_private.conversions c on c.visit_id = v.id
    group by v.id
  )
  select source, count(*), count(*) filter (where attributed > 0), sum(attributed)::bigint
  from sessions group by source order by count(*) desc, source;
$$;

revoke all on function public.record_visit(uuid,jsonb),
  public.record_conversion(uuid,uuid), public.analytics_summary()
  from public, anon, authenticated, service_role;
grant execute on function public.record_visit(uuid,jsonb), public.analytics_summary() to anon, authenticated;
grant execute on function public.record_conversion(uuid,uuid) to authenticated;

commit;
