-- Agenda Harian: Personal Daily Planner. Hanya menambah; data lama tidak diubah atau dihapus.
-- Jalankan sesudah 001-006. Aman dijalankan ulang.
begin;

alter table public.tasks
  add column if not exists remind_minutes int check (remind_minutes between 0 and 1440),
  add column if not exists subtasks jsonb not null default '[]' check (jsonb_typeof(subtasks) = 'array'),
  add column if not exists estimate_minutes int check (estimate_minutes between 1 and 1440),
  add column if not exists actual_minutes int check (actual_minutes between 0 and 1440),
  add column if not exists reflection jsonb not null default '{}' check (jsonb_typeof(reflection) = 'object'),
  add column if not exists attachments jsonb not null default '[]' check (jsonb_typeof(attachments) = 'array'),
  add column if not exists series_id uuid,
  add column if not exists rescheduled_from uuid references public.tasks(id) on delete set null;

-- Status lama (menunggu, selesai, batal) tetap berlaku; ditambah tiga status baru.
alter table public.tasks drop constraint if exists tasks_status_check;
alter table public.tasks add constraint tasks_status_check
  check (status in ('menunggu','selesai','sebagian','tidak','dijadwalkan_ulang','batal'));

-- Refleksi harian agenda disimpan terpisah dari refleksi di Jurnalku.
alter table public.reflections drop constraint if exists reflections_period_check;
alter table public.reflections add constraint reflections_period_check check (period in ('harian','bulanan','agenda'));

create table if not exists public.task_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 30),
  color text not null default '#e9d5ff' check (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);
alter table public.task_categories enable row level security;
revoke all on public.task_categories from anon;
grant select, insert, update, delete on public.task_categories to authenticated;
drop policy if exists milik_sendiri on public.task_categories;
create policy milik_sendiri on public.task_categories for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Jadwal ulang dalam satu transaksi: salinan dibuat dan agenda lama ditandai, atau tidak sama sekali.
create or replace function public.jadwalkan_ulang(p_id uuid, p_date date, p_start time, p_end time)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare lama public.tasks; baru uuid;
begin
  select * into lama from public.tasks where id = p_id and status <> 'dijadwalkan_ulang' for update;
  if not found then raise exception 'Agenda tidak ditemukan atau sudah dijadwalkan ulang'; end if;
  insert into public.tasks (title, description, date, start_time, end_time, deadline, priority, category,
    remind_minutes, subtasks, estimate_minutes, attachments, rescheduled_from)
  values (lama.title, lama.description, p_date, p_start, p_end, lama.deadline, lama.priority, lama.category,
    case when p_start is null then null else lama.remind_minutes end, lama.subtasks, lama.estimate_minutes, lama.attachments, lama.id)
  returning id into baru;
  update public.tasks set status = 'dijadwalkan_ulang', attachments = '[]', remind_minutes = null where id = p_id;
  return baru;
end $$;
revoke all on function public.jadwalkan_ulang(uuid, date, time, time) from public, anon;
grant execute on function public.jadwalkan_ulang(uuid, date, time, time) to authenticated;

-- Lampiran: bucket privat, maksimal 5 MB, tiap akun hanya bisa mengakses foldernya sendiri.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lampiran', 'lampiran', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists lampiran_milik_sendiri on storage.objects;
create policy lampiran_milik_sendiri on storage.objects for all to authenticated
  using (bucket_id = 'lampiran' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'lampiran' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
