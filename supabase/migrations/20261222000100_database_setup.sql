begin;

create schema metacerta_private;
revoke all on schema metacerta_private from public, anon, authenticated;

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (name ~ '[^[:space:]]'),
  target_amount_cents bigint not null check (target_amount_cents between 1 and 9007199254740991),
  deadline date not null check (isfinite(deadline)),
  category text not null check (category ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index goals_user_created on public.goals (user_id, created_at desc);

create function metacerta_private.touch_goal() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger goals_updated before update on public.goals
for each row execute function metacerta_private.touch_goal();

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  amount_cents bigint not null check (amount_cents between 1 and 9007199254740991),
  description text,
  created_at timestamptz not null default now()
);

create index transactions_goal_created on public.transactions (goal_id, created_at desc);

alter table public.goals enable row level security;
alter table public.transactions enable row level security;

revoke all on public.goals, public.transactions from public, anon, authenticated;
grant select, delete on public.goals, public.transactions to authenticated;
grant insert (name, target_amount_cents, deadline, category),
      update (name, target_amount_cents, deadline, category)
  on public.goals to authenticated;
grant insert (goal_id, amount_cents, description),
      update (amount_cents, description)
  on public.transactions to authenticated;

create policy own_goals on public.goals for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Para ALL, o PostgreSQL também aplica USING como WITH CHECK quando omitido.
create policy own_transactions on public.transactions for all to authenticated
  using (exists (
    select 1 from public.goals g
    where g.id = goal_id and g.user_id = (select auth.uid())
  ));

create table metacerta_private.visits (
  id uuid primary key default gen_random_uuid(),
  visited_at timestamptz not null default now(),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text
);

create table metacerta_private.conversions (
  goal_id uuid primary key references public.goals(id) on delete cascade,
  visit_id uuid not null references metacerta_private.visits(id) on delete cascade,
  converted_at timestamptz not null default now()
);

create index conversions_visit on metacerta_private.conversions (visit_id);
alter table metacerta_private.visits enable row level security;
alter table metacerta_private.conversions enable row level security;
revoke all on all tables in schema metacerta_private from public, anon, authenticated;

commit;
