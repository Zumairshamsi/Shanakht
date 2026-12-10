-- =============================================================================
-- Human or AI? — Supabase schema (Person 2: Identity & Data Layer)
-- Run this once in Supabase Dashboard > SQL Editor > New query.
-- It is idempotent: safe to re-run.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Profiles (one row per auth user)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  avatar_url text,
  username text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_username_unique_idx
  on public.profiles (lower(username))
  where username is not null;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. Enrolled reference samples (private files live in Storage)
-- -----------------------------------------------------------------------------
create table if not exists public.samples (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('image', 'audio')),
  storage_path text not null,
  file_name text,
  mime_type text,
  size_bytes bigint,
  angle text,
  duration_sec numeric,
  created_at timestamptz not null default now(),
  unique (user_id, storage_path)
);

create index if not exists samples_user_id_idx on public.samples (user_id);
create index if not exists samples_user_type_idx on public.samples (user_id, type);

-- -----------------------------------------------------------------------------
-- 3. Auto-create a profile when a user signs up (email/password or Google)
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
begin
  v_username := nullif(trim(new.raw_user_meta_data ->> 'username'), '');
  insert into public.profiles (id, email, display_name, avatar_url, username)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(v_username, ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url',
    v_username
  )
  on conflict (id) do update
    set email = excluded.email,
        display_name = coalesce(public.profiles.display_name, excluded.display_name),
        avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
        username = coalesce(public.profiles.username, excluded.username);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for users who already existed.
insert into public.profiles (id, email, display_name, avatar_url, username)
select
  u.id,
  u.email,
  coalesce(
    u.raw_user_meta_data ->> 'full_name',
    u.raw_user_meta_data ->> 'name',
    split_part(coalesce(u.email, ''), '@', 1)
  ),
  u.raw_user_meta_data ->> 'avatar_url',
  nullif(trim(u.raw_user_meta_data ->> 'username'), '')
from auth.users u
on conflict (id) do nothing;

-- Resolve a username to an email for sign-in. Callable by anon/authenticated.
create or replace function public.get_email_for_username(p_username text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  select p.email into v_email
  from public.profiles p
  where lower(p.username) = lower(trim(p_username))
  limit 1;
  return v_email;
end;
$$;

revoke all on function public.get_email_for_username(text) from public;
grant execute on function public.get_email_for_username(text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. Row Level Security — users can only touch their own rows
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.samples enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "samples: read own" on public.samples;
create policy "samples: read own"
  on public.samples for select
  using (auth.uid() = user_id);

drop policy if exists "samples: insert own" on public.samples;
create policy "samples: insert own"
  on public.samples for insert
  with check (auth.uid() = user_id);

drop policy if exists "samples: update own" on public.samples;
create policy "samples: update own"
  on public.samples for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "samples: delete own" on public.samples;
create policy "samples: delete own"
  on public.samples for delete
  using (auth.uid() = user_id);

-- Explicit grants for the Data API (RLS still applies).
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.samples to authenticated;
grant all on public.profiles to service_role;
grant all on public.samples to service_role;

-- -----------------------------------------------------------------------------
-- 5. Private Storage bucket for enrolled samples
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'samples',
  'samples',
  false,
  12582912, -- 12 MB
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'audio/mpeg',
    'audio/wav',
    'audio/x-wav',
    'audio/mp4',
    'audio/x-m4a',
    'audio/m4a',
    'audio/aac',
    'audio/ogg',
    'audio/webm'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Path layout: {user_id}/{image|audio}/{uuid}.{ext}
drop policy if exists "samples storage: read own" on storage.objects;
create policy "samples storage: read own"
  on storage.objects for select
  using (
    bucket_id = 'samples'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "samples storage: insert own" on storage.objects;
create policy "samples storage: insert own"
  on storage.objects for insert
  with check (
    bucket_id = 'samples'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "samples storage: update own" on storage.objects;
create policy "samples storage: update own"
  on storage.objects for update
  using (
    bucket_id = 'samples'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'samples'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "samples storage: delete own" on storage.objects;
create policy "samples storage: delete own"
  on storage.objects for delete
  using (
    bucket_id = 'samples'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
