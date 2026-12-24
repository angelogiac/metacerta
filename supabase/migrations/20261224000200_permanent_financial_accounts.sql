begin;

-- O papel authenticated inclui sessões anônimas. Exigir a declaração explícita
-- de conta permanente, além das políticas de propriedade que já existem.
create policy permanent_goals on public.goals
  as restrictive for all to authenticated
  using ((select auth.jwt() ->> 'is_anonymous') = 'false')
  with check ((select auth.jwt() ->> 'is_anonymous') = 'false');

create policy permanent_transactions on public.transactions
  as restrictive for all to authenticated
  using ((select auth.jwt() ->> 'is_anonymous') = 'false')
  with check ((select auth.jwt() ->> 'is_anonymous') = 'false');

commit;
