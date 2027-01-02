# Human Habbit (Tahap 1)

## Menjalankan
1. Pasang Node.js 20 atau lebih baru.
2. `npm install`
3. Salin `.env.example` menjadi `.env.local`, isi dua nilainya.
4. `npm run dev`, buka http://localhost:5173

## Supabase
1. Buat proyek di supabase.com.
2. SQL Editor: jalankan `supabase/001_profiles.sql` (sebelum login pertama), lalu `002` sampai `005` sesuai urutan nomor.
3. Salin Project URL ke `VITE_SUPABASE_URL` dan anon/publishable key ke `VITE_SUPABASE_ANON_KEY`. Jangan pakai service_role atau secret key.

## Google OAuth
1. Google Cloud Console: buat OAuth Client ID tipe "Web application".
2. Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback` (tersalin dari Supabase > Authentication > Providers > Google).
3. Tempel Client ID dan Client Secret ke provider Google di Supabase, lalu aktifkan.
4. Supabase > Authentication > URL Configuration: Site URL dan Redirect URLs `http://localhost:5173` (tambahkan domain Vercel saat deploy).
5. Selama consent screen berstatus Testing, tambahkan emailmu sebagai test user.

## GitHub
1. github.com > New repository, nama `human-habbit`, pilih Private. Jangan centang README, .gitignore, atau license.
2. Pasang Git, lalu di folder proyek (setelah `npm install`):

       git init -b main
       git add .
       git status
       git commit -m "Tahap 1: fondasi Human Habbit"
       git remote add origin https://github.com/USERNAME/human-habbit.git
       git push -u origin main

## Vercel
1. vercel.com > Add New > Project > impor repositori ini (preset Vite).
2. Isi Environment Variables `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`, lalu Deploy.
3. Tambahkan domain Vercel ke Site URL dan Redirect URLs di Supabase.

## Tahap Ruang Diri
Jalankan `supabase/005_refleksi.sql` setelah skrip 001 sampai 004.

## Tahap Kesehatan Pribadi
Jalankan `supabase/006_siklus.sql` sekali di SQL Editor, sesudah skrip 001 sampai 005.

## Agenda Harian
Jalankan `supabase/007_agenda.sql` di SQL Editor sebelum deploy versi ini. Skrip hanya menambah kolom, tabel kategori, fungsi jadwal ulang, dan bucket privat `lampiran`.
