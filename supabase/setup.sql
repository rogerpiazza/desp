-- Desp · setup do Supabase. Cole no SQL Editor e clique em Run (pode rodar mais de uma vez).
-- Uma linha por usuário; o app guarda todo o orçamento no campo `data` (jsonb).
-- `version` é uma trava otimista: dois aparelhos gravando ao mesmo tempo nunca se sobrescrevem.

create table if not exists public.budgets (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb       not null default '{}'::jsonb,
  version    integer     not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.budgets enable row level security;

drop policy if exists "budgets_select_own" on public.budgets;
drop policy if exists "budgets_insert_own" on public.budgets;
drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_select_own" on public.budgets for select to authenticated using (auth.uid() = user_id);
create policy "budgets_insert_own" on public.budgets for insert to authenticated with check (auth.uid() = user_id);
create policy "budgets_update_own" on public.budgets for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on public.budgets from anon;
grant select, insert, update on public.budgets to authenticated;

create or replace function public.budgets_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists budgets_touch on public.budgets;
create trigger budgets_touch before update on public.budgets
  for each row execute function public.budgets_touch();
