-- Template aktivitas. Jalankan sesudah 009. Aman diulang.
begin;
create table if not exists public.task_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 120),
  start_time time, category text not null default '',
  priority text not null default 'sedang' check (priority in ('rendah','sedang','tinggi')),
  unique (user_id, title)
);
alter table public.task_templates enable row level security;
revoke all on public.task_templates from anon;
grant select, insert, update, delete on public.task_templates to authenticated;
drop policy if exists milik_sendiri on public.task_templates;
create policy milik_sendiri on public.task_templates for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
