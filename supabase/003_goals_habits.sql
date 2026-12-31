create or replace function public.sentuh_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null, description text not null default '',
  category text not null, period text not null,
  start_date date not null, target_date date,
  progress int not null default 0 check (progress between 0 and 100),
  status text not null default 'berjalan', notes text not null default '', evaluation text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null, description text not null default '', category text not null default '',
  icon text not null default '🌱', color text not null default '#657458',
  days int[] not null check (cardinality(days) > 0),
  start_date date not null, target_date date, archived boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  habit_id uuid not null, date date not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (habit_id, date),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
do $$ declare t text; begin
  foreach t in array array['goals','habits','habit_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists milik_sendiri on public.%I', t);
    execute format('create policy milik_sendiri on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create or replace trigger sentuh before update on public.%I for each row execute function public.sentuh_updated_at()', t);
  end loop;
end $$;
