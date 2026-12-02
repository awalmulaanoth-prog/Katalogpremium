-- KATALOG PREMIUM: skema awal, RLS, Storage
-- Jalankan sekali di Supabase Dashboard > SQL Editor.

create extension if not exists pg_trgm with schema extensions;

-- ============ TABEL ============
create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
-- Hanya satu baris yang boleh ada: satu administrator.
create unique index admin_users_single_row on public.admin_users ((true));

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name_id text not null,
  name_en text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description_id text,
  description_en text,
  icon text not null default 'package',
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name_id text not null,
  name_en text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  short_description_id text,
  short_description_en text,
  description_id text,
  description_en text,
  developer text,
  version text,
  rating numeric(2,1) not null default 0 check (rating >= 0 and rating <= 5),
  android_requirement text,
  tutorial_url text,
  support_url text,
  icon_url text,
  is_featured boolean not null default false,
  is_recommended boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published')),
  download_count bigint not null default 0 check (download_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index applications_status_published_idx on public.applications (status, published_at desc);
create index applications_category_idx on public.applications (category_id);
create index applications_popular_idx on public.applications (download_count desc);
create index applications_rating_idx on public.applications (rating desc);
create index applications_name_id_trgm on public.applications using gin (name_id extensions.gin_trgm_ops);
create index applications_name_en_trgm on public.applications using gin (name_en extensions.gin_trgm_ops);

create table public.application_files (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  file_name text not null,
  file_type text,
  file_size text,
  version text,
  download_url text not null check (download_url ~* '^https?://'),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index application_files_app_idx on public.application_files (application_id);
create unique index application_files_one_primary on public.application_files (application_id) where is_primary;

create table public.application_screenshots (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  image_path text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index application_screenshots_app_idx on public.application_screenshots (application_id, sort_order);

create table public.website_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique,
  setting_value jsonb not null default '""'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.download_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index download_events_app_time_idx on public.download_events (application_id, created_at desc);
create index download_events_dedupe_idx on public.download_events (application_id, ip_hash, created_at desc);

create table public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references public.admin_users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  detail text,
  created_at timestamptz not null default now()
);
create index admin_activity_logs_time_idx on public.admin_activity_logs (created_at desc);

-- ============ TRIGGER ============
create function public.set_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

create trigger categories_updated before update on public.categories
  for each row execute function public.set_updated_at();
create trigger applications_updated before update on public.applications
  for each row execute function public.set_updated_at();
create trigger website_settings_updated before update on public.website_settings
  for each row execute function public.set_updated_at();

create function public.set_published_at() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;
create trigger applications_published_at before insert or update on public.applications
  for each row execute function public.set_published_at();

-- download_count hanya boleh berubah lewat record_download().
create function public.guard_download_count() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('app.allow_count', true), 'off') <> 'on' then
    if tg_op = 'INSERT' then
      new.download_count := 0;
    else
      new.download_count := old.download_count;
    end if;
  end if;
  return new;
end $$;
create trigger applications_guard_count before insert or update on public.applications
  for each row execute function public.guard_download_count();

-- ============ FUNGSI ============
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- Dipanggil HANYA oleh server (service role) dari route /api/download.
create function public.record_download(p_application_id uuid, p_ip_hash text default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from applications where id = p_application_id and status = 'published') then
    return false;
  end if;
  if p_ip_hash is not null and exists (
    select 1 from download_events
    where application_id = p_application_id and ip_hash = p_ip_hash
      and created_at > now() - interval '1 hour'
  ) then
    return false;
  end if;
  insert into download_events (application_id, ip_hash) values (p_application_id, p_ip_hash);
  perform set_config('app.allow_count', 'on', true);
  update applications set download_count = download_count + 1 where id = p_application_id;
  return true;
end $$;
revoke all on function public.record_download(uuid, text) from public, anon, authenticated;
grant execute on function public.record_download(uuid, text) to service_role;

-- ============ RLS ============
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.applications enable row level security;
alter table public.application_files enable row level security;
alter table public.application_screenshots enable row level security;
alter table public.website_settings enable row level security;
alter table public.download_events enable row level security;
alter table public.admin_activity_logs enable row level security;

-- Publik (anon + authenticated) hanya membaca konten yang dipublikasikan
create policy "public read categories" on public.categories
  for select using (is_active);
create policy "public read applications" on public.applications
  for select using (status = 'published');
create policy "public read files" on public.application_files
  for select using (exists (select 1 from public.applications a
    where a.id = application_id and a.status = 'published'));
create policy "public read screenshots" on public.application_screenshots
  for select using (exists (select 1 from public.applications a
    where a.id = application_id and a.status = 'published'));
-- website_settings dibaca publik. JANGAN simpan rahasia di sini.
create policy "public read settings" on public.website_settings
  for select using (true);

-- Admin: akses penuh
create policy "admin all categories" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all applications" on public.applications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all files" on public.application_files
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all screenshots" on public.application_screenshots
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all settings" on public.website_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin read downloads" on public.download_events
  for select to authenticated using (public.is_admin());
create policy "admin read logs" on public.admin_activity_logs
  for select to authenticated using (public.is_admin());
create policy "admin write logs" on public.admin_activity_logs
  for insert to authenticated with check (public.is_admin());
create policy "admin read self" on public.admin_users
  for select to authenticated using (user_id = auth.uid());
-- download_events: tidak ada policy insert/update/delete, hanya service role via RPC.
-- admin_users: tidak ada policy tulis, dibuat manual lewat SQL Editor.

-- ============ STORAGE ============
-- Hanya gambar. Semua bucket publik (URL bisa dibuka, tidak bisa di-list). File unduhan memakai link eksternal.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('app-icons', 'app-icons', true, 2097152, array['image/webp','image/png','image/jpeg']),
  ('app-screenshots', 'app-screenshots', true, 5242880, array['image/webp','image/png','image/jpeg']),
  ('website-assets', 'website-assets', true, 2097152, array['image/webp','image/png','image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "admin manage storage" on storage.objects
  for all to authenticated
  using (bucket_id in ('app-icons','app-screenshots','website-assets') and public.is_admin())
  with check (bucket_id in ('app-icons','app-screenshots','website-assets') and public.is_admin());

-- ============ DATA AWAL (konfigurasi, bukan data dummy) ============
insert into public.categories (name_id, name_en, slug, icon, sort_order) values
  ('Aplikasi Android', 'Android Apps', 'aplikasi-android', 'smartphone', 1),
  ('Game Android', 'Android Games', 'game-android', 'gamepad-2', 2),
  ('File / Tools', 'Files / Tools', 'file-tools', 'wrench', 3),
  ('Aplikasi Premium', 'Premium Apps', 'premium-apps', 'crown', 4);

insert into public.website_settings (setting_key, setting_value) values
  ('site_name', '"KATALOG PREMIUM"'),
  ('site_description', '""'),
  ('default_language', '"id"'),
  ('default_theme', '"dark"'),
  ('tutorial_url', '""'),
  ('support_url', '""'),
  ('social_telegram', '""'),
  ('social_whatsapp', '""'),
  ('social_instagram', '""'),
  ('social_youtube', '""'),
  ('footer_description', '""'),
  ('copyright_text', '""'),
  ('logo_url', '""'),
  ('favicon_url', '""'),
  ('seo_title', '""'),
  ('seo_description', '""'),
  ('seo_keywords', '""'),
  ('og_image_url', '""'),
  ('site_url', '""'),
  ('footer_links', '""');
