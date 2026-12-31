create table if not exists public.quran_logs (
  date date not null, surah text not null,
  ayah_start int not null check (ayah_start > 0), ayah_end int not null check (ayah_end > 0),
  juz int not null check (juz between 1 and 30),
  page_start int not null check (page_start between 1 and 604), page_end int not null check (page_end between 1 and 604 and page_end >= page_start),
  notes text not null default '', reflection text not null default ''
);
create table if not exists public.journal_entries (
  date date not null, type text not null, title text not null, content text not null default '',
  mood text not null, tags text not null default '',
  achievements text not null default '', lessons text not null default '', improvements text not null default ''
);
create table if not exists public.reminders (
  text text not null, date date, time time, repeat text not null default 'sekali', pinned text not null default 'ya'
);
create table if not exists public.user_settings (
  quran_target int not null default 2 check (quran_target between 1 and 604), khatam_start date
);
do $$ declare t text; begin
  foreach t in array array['quran_logs','journal_entries','reminders','user_settings'] loop
    execute format('alter table public.%I add column if not exists id uuid primary key default gen_random_uuid(), add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, add column if not exists created_at timestamptz not null default now(), add column if not exists updated_at timestamptz not null default now()', t);
    execute format('create index if not exists %I on public.%I (user_id)', t || '_user', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists milik_sendiri on public.%I', t);
    execute format('create policy milik_sendiri on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create or replace trigger sentuh before update on public.%I for each row execute function public.sentuh_updated_at()', t);
  end loop;
end $$;
create unique index if not exists user_settings_satu on public.user_settings (user_id);
