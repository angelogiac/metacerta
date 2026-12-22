begin;

alter table public.transactions add column occurred_on date;

update public.transactions
set occurred_on = (created_at at time zone 'America/Sao_Paulo')::date
where occurred_on is null;

alter table public.transactions
  alter column occurred_on set default ((now() at time zone 'America/Sao_Paulo')::date),
  alter column occurred_on set not null,
  add constraint transactions_occurred_on_valid check (
    occurred_on between date '0001-01-01' and (created_at at time zone 'America/Sao_Paulo')::date
  );

grant insert (occurred_on) on public.transactions to authenticated;

commit;
