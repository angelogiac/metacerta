-- Apenas em banco descartável vazio com as migrações aplicadas. Tudo é revertido.
begin;
do $$
begin
  assert not exists (select from metacerta_private.visits);
  assert to_regprocedure('public.record_visit(uuid,jsonb)') is null;
  assert to_regprocedure('public.record_conversion(uuid,uuid)') is null;
  assert not has_function_privilege('anon','public.record_visit(uuid,jsonb,text,text)','EXECUTE');
  assert not has_function_privilege('authenticated','public.record_visit(uuid,jsonb,text,text)','EXECUTE');
  assert not has_function_privilege('anon','public.record_conversion(uuid,uuid,uuid,text,text)','EXECUTE');
  assert not has_function_privilege('authenticated','public.record_conversion(uuid,uuid,uuid,text,text)','EXECUTE');
  assert not has_schema_privilege('authenticated','metacerta_private','USAGE');
  assert not has_schema_privilege('anon','metacerta_private','USAGE');
end;
$$;

-- Identidades temporárias exclusivas desta transação.
insert into auth.users (id) values ('00000000-0000-4000-8000-000000000001');
insert into public.goals (id,user_id,name,target_amount_cents,category,deadline)
select ('00000000-0000-4000-8000-00000000001'||n)::uuid,
       '00000000-0000-4000-8000-000000000001','QA',100,'other','2030-01-01'
from generate_series(1,3) n;

set local role service_role;
do $$
declare
  owner_id uuid := '00000000-0000-4000-8000-000000000001';
  v uuid := gen_random_uuid();
  d uuid := gen_random_uuid();
  g uuid := '00000000-0000-4000-8000-000000000011';
  proof text := repeat('a',64);
  origin text := repeat('b',64);
begin
  assert public.record_visit(v,'{"utm_source":"instagram"}',proof,origin);
  assert public.record_visit(v,'{}',proof,origin);
  assert not public.record_visit(v,'{}',repeat('c',64),origin);
  assert public.record_visit(d,'{}',proof,origin);
  assert public.record_visit(gen_random_uuid(),'{"utm_source":"google"}',proof,origin);
  assert public.record_visit(gen_random_uuid(),'{"utm_term":"teste"}',proof,origin);
  assert public.record_visit(gen_random_uuid(),'{"utm_source":"whatsapp"}',proof,origin);
  assert not public.record_conversion(g,v,gen_random_uuid(),proof,origin);
  assert not public.record_conversion(g,v,owner_id,repeat('c',64),origin);
  assert public.record_conversion(g,gen_random_uuid(),owner_id,proof,origin) is null;
  assert public.record_conversion(g,v,owner_id,proof,origin);
  assert public.record_conversion(g,v,owner_id,proof,origin);
  assert not public.record_conversion(g,d,owner_id,proof,origin);
  assert public.record_conversion('00000000-0000-4000-8000-000000000012',v,owner_id,proof,origin);
  assert public.record_conversion('00000000-0000-4000-8000-000000000013',d,owner_id,proof,origin);
  begin
    perform public.record_visit(gen_random_uuid(),'{"utm_source":"a@example.com"}',proof,origin);
    raise exception 'UTM inesperadamente aceita';
  exception when invalid_parameter_value then null;
  end;
  for i in 8..12 loop
    assert public.record_visit(v,'{}',proof,origin);
  end loop;
  assert not public.record_visit(gen_random_uuid(),'{}',proof,origin);
  for i in 9..30 loop
    assert public.record_conversion(g,v,owner_id,proof,origin);
  end loop;
  assert not public.record_conversion(g,v,owner_id,proof,origin);
  assert public.record_visit(v,'{}',proof,repeat('d',64));
  for i in 14..240 loop
    assert public.record_visit(v,'{}',proof,lpad(i::text,64,'0'));
  end loop;
  assert not public.record_visit(gen_random_uuid(),'{}',proof,repeat('e',64));
end;
$$;

set local role anon;
do $$
begin
  assert (select sum(visits)=5 and sum(converted)=2 and sum(goals)=3 from public.analytics_summary());
  assert (select goals=2 and converted=1 from public.analytics_summary() where channel='Instagram');
  assert not exists (select from public.analytics_summary()
    where channel not in ('Direto','Instagram','Google','WhatsApp','Outros'));
end;
$$;
rollback;
