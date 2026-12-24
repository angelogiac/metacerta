-- Apenas em banco descartável com as migrações do projeto e auth.uid().
begin;
insert into auth.users (id) values
 ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');

set local role authenticated;
set local request.jwt.claims = '{"is_anonymous":false}';
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
insert into public.goals(name,category,deadline,target_amount_cents,priority,favorite)
  values ('QA','home','2031-01-01',10000,3,true);
insert into public.transactions(goal_id,amount_cents,request_id)
  select id,150,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' from public.goals;
do $$
begin
  assert (select count(*) from public.transactions)=1;
  begin
    insert into public.transactions(goal_id,amount_cents,request_id)
      select id,150,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' from public.goals;
    raise exception 'Envio duplicado';
  exception when unique_violation then null;
  end;
  begin
    update public.goals set priority=4;
    raise exception 'Prioridade inválida aceita';
  exception when check_violation then null;
  end;
  begin
    update public.transactions set occurred_on=current_date+2;
    raise exception 'Data futura aceita';
  exception when check_violation then null;
  end;
  begin
    update public.goals set user_id='22222222-2222-4222-8222-222222222222';
    raise exception 'Transferência indevida';
  exception when insufficient_privilege then null;
  end;
  update public.goals set favorite=false,priority=1,color='green',icon='book',name='Alterada';
  assert found;
  update public.transactions set occurred_on=current_date-2,amount_cents=250,description='Editado';
  assert found;
end;
$$;
-- Mesmo UUID, mas sessão ainda anônima. A propriedade por si só não basta.
set local request.jwt.claims = '{"is_anonymous":true}';
do $$
begin
  assert not exists (select from public.goals);
  assert not exists (select from public.transactions);
  begin
    insert into public.goals(name,category,deadline,target_amount_cents)
      values ('Bloqueada','home','2031-01-01',10000);
    raise exception 'Sessão anônima conseguiu inserir';
  exception when insufficient_privilege then null;
  end;
end;
$$;
set local request.jwt.claims = '{"is_anonymous":false}';
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
do $$
begin
  assert not exists (select from public.goals);
  assert not exists (select from public.transactions);
  update public.goals set favorite=true;
  assert not found;
  update public.transactions set amount_cents=999;
  assert not found;
  delete from public.transactions;
  assert not found;
  delete from public.goals;
  assert not found;
end;
$$;
reset role;
insert into metacerta_private.visits default values;
insert into metacerta_private.conversions(goal_id,visit_id)
  select g.id,v.id from public.goals g cross join metacerta_private.visits v;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$
begin
  assert exists (select from public.transactions where amount_cents=250);
  delete from public.transactions;
  assert found;
  insert into public.transactions(goal_id,amount_cents) select id,250 from public.goals;
  delete from public.goals where name='Alterada' and not favorite;
  assert found;
end;
$$;
reset role;
do $$
begin
  assert not exists (select from public.transactions);
  assert not exists (select from metacerta_private.conversions);
  assert exists (select from metacerta_private.visits);
end;
$$;
rollback;
