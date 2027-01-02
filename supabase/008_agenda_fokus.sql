-- Fokus Hari Ini dan status "berlangsung". Jalankan sesudah 007. Aman diulang; data lama tetap.
begin;
alter table public.tasks add column if not exists focus boolean not null default false;
alter table public.tasks drop constraint if exists tasks_status_check;
alter table public.tasks add constraint tasks_status_check
  check (status in ('menunggu','berlangsung','selesai','sebagian','tidak','dijadwalkan_ulang','batal'));
create or replace function public.batas_fokus() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.focus and new.status not in ('batal','dijadwalkan_ulang') and (
    select count(*) from public.tasks where user_id = new.user_id and date = new.date and focus
      and id <> new.id and status not in ('batal','dijadwalkan_ulang')) >= 3
  then raise exception 'Maksimal tiga fokus per hari'; end if;
  return new;
end $$;
create or replace trigger tasks_fokus before insert or update of focus, date, status on public.tasks
  for each row execute function public.batas_fokus();
commit;
