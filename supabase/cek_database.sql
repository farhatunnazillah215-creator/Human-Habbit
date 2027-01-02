-- Pemeriksaan database Human Habbit. Hanya membaca, tidak mengubah apa pun.
-- Tempel di Supabase > SQL Editor > Run. Baris "PERIKSA" muncul paling atas.
with perlu(tabel, kolom) as (values
  ('profiles', 'user_id,full_name,avatar_url'),
  ('tasks', 'id,user_id,title,description,date,start_time,end_time,deadline,priority,category,status,remind_minutes,subtasks,estimate_minutes,actual_minutes,reflection,attachments,series_id,rescheduled_from'),
  ('task_categories', 'id,user_id,name,color'),
  ('goals', 'id,user_id,title,description,category,period,start_date,target_date,progress,status,notes,evaluation,created_at,updated_at'),
  ('habits', 'id,user_id,name,description,category,icon,color,days,start_date,target_date,archived,created_at'),
  ('habit_logs', 'id,user_id,habit_id,date'),
  ('quran_logs', 'id,user_id,date,surah,ayah_start,ayah_end,juz,page_start,page_end,notes,reflection'),
  ('journal_entries', 'id,user_id,date,type,title,content,mood,tags,achievements,lessons,improvements'),
  ('reminders', 'id,user_id,text,date,time,repeat,pinned,updated_at'),
  ('user_settings', 'id,user_id,quran_target,khatam_start'),
  ('reflections', 'id,user_id,period,date,answers'),
  ('cycle_settings', 'user_id,active'),
  ('period_logs', 'id,user_id,start_date,end_date,notes')
),
hasil(pemeriksaan, lolos) as (
  select 'Kolom lengkap: ' || p.tabel,
    not exists (select 1 from unnest(string_to_array(p.kolom, ',')) k
      where not exists (select 1 from information_schema.columns c
        where c.table_schema = 'public' and c.table_name = p.tabel and c.column_name = k))
  from perlu p
  union all
  select 'RLS aktif: ' || p.tabel,
    coalesce((select c.relrowsecurity from pg_class c where c.oid = to_regclass('public.' || p.tabel)), false)
  from perlu p
  union all
  select 'Aturan akses hanya milik sendiri: ' || p.tabel,
    exists (select 1 from pg_policies x where x.schemaname = 'public' and x.tablename = p.tabel)
    and not exists (select 1 from pg_policies x where x.schemaname = 'public' and x.tablename = p.tabel
      and coalesce(x.qual, x.with_check, '') not like '%auth.uid()%')
  from perlu p
  union all
  select 'Kunci unik: ' || u.tabel || ' (' || u.kolom || ')',
    exists (select 1 from pg_index i
      where i.indrelid = to_regclass('public.' || u.tabel) and i.indisunique
        and (select string_agg(a.attname::text, ',' order by a.attname::text) from pg_attribute a
             where a.attrelid = i.indrelid and a.attnum = any(i.indkey)) = u.kolom)
  from (values ('habit_logs', 'date,habit_id'), ('user_settings', 'user_id'), ('reflections', 'date,period,user_id'), ('cycle_settings', 'user_id'), ('period_logs', 'start_date,user_id'), ('task_categories', 'name,user_id')) u(tabel, kolom)
  union all
  select 'Fungsi jadwal ulang ada', to_regprocedure('public.jadwalkan_ulang(uuid,date,time without time zone,time without time zone)') is not null
  union all
  select 'Aturan akses lampiran', exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'lampiran_milik_sendiri')
  union all
  select 'Profil dibuat otomatis saat daftar',
    exists (select 1 from pg_trigger where tgname = 'setelah_daftar' and tgrelid = to_regclass('auth.users'))
)
select case when lolos then 'LOLOS' else 'PERIKSA' end as status, pemeriksaan
from hasil order by lolos, pemeriksaan;
