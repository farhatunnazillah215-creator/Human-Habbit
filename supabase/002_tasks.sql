create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  description text not null default '',
  date date not null,
  start_time time, end_time time, deadline date,
  priority text not null default 'sedang' check (priority in ('rendah','sedang','tinggi')),
  category text not null default '',
  status text not null default 'menunggu' check (status in ('menunggu','selesai','batal')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time is null or start_time is null or end_time > start_time)
);
create index tasks_user_date on public.tasks (user_id, date);
alter table public.tasks enable row level security;
create policy "tugas milik sendiri" on public.tasks for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create function public.sentuh_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger tasks_updated before update on public.tasks for each row execute function public.sentuh_updated_at();
