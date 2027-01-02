-- Kesehatan Pribadi: pelacak menstruasi (opsional). Aman dijalankan ulang.
create table if not exists public.cycle_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  active boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.period_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  start_date date not null,
  end_date date check (end_date is null or (end_date >= start_date and end_date - start_date <= 30)),
  notes text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, start_date)
);
do $$ declare t text; begin
  foreach t in array array['cycle_settings','period_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists milik_sendiri on public.%I', t);
    execute format('create policy milik_sendiri on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create or replace trigger sentuh before update on public.%I for each row execute function public.sentuh_updated_at()', t);
  end loop;
end $$;
