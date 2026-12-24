begin;
alter table public.goals
  add column favorite boolean not null default false,
  add column priority smallint not null default 2 check (priority between 1 and 3),
  add column icon text not null default 'auto' check (icon in ('auto','plane','home','shield','target','car','book')),
  add column color text not null default 'auto' check (color in ('auto','green','blue','orange','purple'));

grant insert (favorite, priority, icon, color), update (favorite, priority, icon, color)
  on public.goals to authenticated;

-- Correções podem ser posteriores à criação, mas nunca futuras.
alter table public.transactions drop constraint transactions_occurred_on_valid,
  add constraint transactions_date_range check (occurred_on between date '0001-01-01' and date '9999-12-31');
create function metacerta_private.validate_event_date() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.occurred_on > (statement_timestamp() at time zone 'America/Sao_Paulo')::date then
    raise exception 'Data futura' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function metacerta_private.validate_event_date() from public, anon, authenticated;
create trigger check_event_date before insert or update of occurred_on on public.transactions
  for each row execute function metacerta_private.validate_event_date();
grant update (occurred_on) on public.transactions to authenticated;

-- Chave de envio, sem impedir aportes legítimos com o mesmo valor.
alter table public.transactions add column request_id uuid,
  add constraint one_submission unique (goal_id, request_id);
grant insert (request_id) on public.transactions to authenticated;
commit;
