create table if not exists public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  period text not null check (period in ('harian','bulanan')),
  date date not null, answers jsonb not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, period, date)
);
alter table public.reflections enable row level security;
drop policy if exists milik_sendiri on public.reflections;
create policy milik_sendiri on public.reflections for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create or replace trigger sentuh before update on public.reflections for each row execute function public.sentuh_updated_at();
