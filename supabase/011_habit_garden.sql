-- Tipe pengukuran kebiasaan. Jalankan sesudah 010. Aman diulang; centang lama tetap dihitung selesai.
begin;
alter table public.habits
  add column if not exists measure_type text not null default 'cek' check (measure_type in ('cek','angka','durasi','mingguan')),
  add column if not exists target int not null default 1 check (target between 1 and 100000),
  add column if not exists unit text not null default '';
alter table public.habit_logs
  add column if not exists value int check (value between 0 and 1000000),
  add column if not exists done boolean not null default true;
commit;
