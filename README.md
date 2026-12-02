# KATALOG PREMIUM

Katalog aplikasi & game: Next.js 15 (App Router) + Supabase + Tailwind. Download memakai **link eksternal**;
yang diunggah ke Supabase Storage hanya **gambar** (icon, screenshot, logo).

> Kode ini ditulis tanpa bisa dijalankan (tidak ada akses npm saat penulisan), jadi **belum pernah di-build**.
> Jalankan langkah "Cek pertama". Jika ada error, kirim teks error lengkapnya ke Claude untuk diperbaiki.

## 1. Cek pertama (di laptop, perlu Node.js 20+)
```bash
npm install
npm run typecheck
npm run build
```

## 2. Siapkan Supabase
1. Buat project di supabase.com (gratis).
2. **SQL Editor**: tempel seluruh isi `supabase/migrations/0001_init.sql`, klik Run.
3. **Authentication > Sign In / Providers**: matikan **Allow new users to sign up**.
4. **Authentication > Users > Add user**: buat akun admin (email + password, centang auto confirm).
5. Jadikan akun itu admin (SQL Editor, ganti emailnya):
```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'EMAIL_ADMIN_KAMU';
```
Hanya satu baris yang bisa ada di tabel ini.

## 3. Environment variables
Salin `.env.example` ke `.env.local` dan isi (Project Settings > API):
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`DOWNLOAD_HASH_SALT` (string acak), `NEXT_PUBLIC_SITE_URL`.
`SUPABASE_SERVICE_ROLE_KEY` hanya di server, jangan diberi awalan `NEXT_PUBLIC_`.

```bash
npm run dev
```
Buka `http://localhost:3000/admin/login`.

## 4. Deploy
Upload ke GitHub (jangan commit `.env.local`), import di Vercel, isi 5 variabel di atas di
Project Settings > Environment Variables, lalu Deploy. Setelah itu isi **Site URL** di Admin > Pengaturan Website.

## Cara kerja singkat
- Publik: `/`, `/catalog`, `/apps/[slug]`, `/legal/[slug]`. Bahasa ID/EN lewat cookie (URL tidak berubah).
- Admin: `/admin` (login `/admin/login`). Kelola aplikasi, kategori, file manager, rating, pengaturan, profil.
- Tombol download memanggil `/api/download/[id]`: server mencatat unduhan (di-hash per IP, maks 1x/jam) lalu
  mengalihkan ke link eksternal. Statistik tidak bisa diubah pengunjung.
- Gambar otomatis diubah ke WebP di browser sebelum diunggah (hemat kuota Storage gratis).
- Draft tidak tampil di publik; admin yang login bisa melihat pratinjau draft lewat tombol Preview.
