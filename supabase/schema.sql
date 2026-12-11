-- Personal Lvling: tabela synchronizacji (prototyp: jeden dokument JSON na użytkownika).
-- Uruchom w Supabase: SQL Editor → New query → wklej → Run.

create table if not exists public.app_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Każdy widzi i zmienia wyłącznie swoje dane (Row Level Security).
alter table public.app_state enable row level security;

drop policy if exists "own row: select" on public.app_state;
drop policy if exists "own row: insert" on public.app_state;
drop policy if exists "own row: update" on public.app_state;
drop policy if exists "own row: delete" on public.app_state;

create policy "own row: select" on public.app_state for select using (auth.uid() = user_id);
create policy "own row: insert" on public.app_state for insert with check (auth.uid() = user_id);
create policy "own row: update" on public.app_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own row: delete" on public.app_state for delete using (auth.uid() = user_id);

-- Realtime: zmiana na telefonie od razu pojawia się na komputerze.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'app_state'
  ) then
    alter publication supabase_realtime add table public.app_state;
  end if;
end $$;
