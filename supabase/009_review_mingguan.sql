-- Refleksi mingguan agenda. Jalankan sesudah 008. Aman diulang.
begin;
alter table public.reflections drop constraint if exists reflections_period_check;
alter table public.reflections add constraint reflections_period_check
  check (period in ('harian','bulanan','agenda','agenda_mingguan'));
commit;
