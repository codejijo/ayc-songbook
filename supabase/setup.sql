-- ============================================================================
-- AYC Choir Songbook - Complete Supabase Setup Script
-- Run this in your Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Private schema for RLS helper functions (not exposed via Data API)
create schema if not exists private;

-- 2. Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  avatar_url text,
  role text not null default 'pending' check (role in ('pending', 'member', 'editor', 'admin')),
  voice_part text check (voice_part in ('soprano', 'alto', 'tenor', 'bass')),
  created_at timestamptz not null default now()
);

create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  composer text,
  musical_key text,
  youtube_url text,
  tags text[] not null default '{}',
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.song_resources (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  name text not null,
  type text not null check (type in ('pdf', 'image', 'audio')),
  part text not null check (part in ('main', 'soprano', 'alto', 'tenor', 'bass')),
  storage_path text not null,
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now()
);

-- 3. Indexes
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_songs_created_by on public.songs(created_by);
create index if not exists idx_songs_updated_at on public.songs(updated_at desc);
create index if not exists idx_songs_tags on public.songs using gin(tags);
create index if not exists idx_song_resources_song_id on public.song_resources(song_id);

-- 4. RLS Helper Functions (in private schema to avoid recursion & public exposure)
create or replace function private.get_my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

create or replace function private.is_approved()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.get_my_role() in ('member', 'editor', 'admin'), false);
$$;

create or replace function private.is_admin_or_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.get_my_role() in ('editor', 'admin'), false);
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.get_my_role() = 'admin', false);
$$;

-- 5. Triggers
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    new.raw_user_meta_data ->> 'avatar_url',
    'pending'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists songs_set_updated_at on public.songs;
create trigger songs_set_updated_at
  before update on public.songs
  for each row execute function public.set_updated_at();

-- 5b. Admin RPCs
create or replace function public.delete_pending_user(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only admins can delete pending access requests';
  end if;

  if target_user_id = (select auth.uid()) then
    raise exception 'Cannot delete your own account';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = target_user_id and role = 'pending'
  ) then
    raise exception 'Pending access request not found';
  end if;

  delete from auth.users where id = target_user_id;
end;
$$;

revoke execute on function public.delete_pending_user(uuid) from public, anon;
grant execute on function public.delete_pending_user(uuid) to authenticated;

-- 6. Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.songs enable row level security;
alter table public.song_resources enable row level security;

-- Profiles Policies
drop policy if exists "Users can view own profile or approved members can view profiles" on public.profiles;
create policy "Users can view own profile or approved members can view profiles"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or private.is_approved());

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "Admins can delete pending profiles" on public.profiles;
create policy "Admins can delete pending profiles"
  on public.profiles for delete
  to authenticated
  using (private.is_admin() and role = 'pending');

-- Songs Policies
drop policy if exists "Approved users can view all songs" on public.songs;
create policy "Approved users can view all songs"
  on public.songs for select
  to authenticated
  using (private.is_approved());

drop policy if exists "Approved users can create songs" on public.songs;
create policy "Approved users can create songs"
  on public.songs for insert
  to authenticated
  with check (private.is_approved() and created_by = (select auth.uid()));

drop policy if exists "Owners, editors, and admins can update songs" on public.songs;
create policy "Owners, editors, and admins can update songs"
  on public.songs for update
  to authenticated
  using (
    private.is_admin_or_editor()
    or (private.is_approved() and created_by = (select auth.uid()))
  )
  with check (
    private.is_admin_or_editor()
    or (private.is_approved() and created_by = (select auth.uid()))
  );

drop policy if exists "Owners, editors, and admins can delete songs" on public.songs;
create policy "Owners, editors, and admins can delete songs"
  on public.songs for delete
  to authenticated
  using (
    private.is_admin_or_editor()
    or (private.is_approved() and created_by = (select auth.uid()))
  );

-- Song Resources Policies
drop policy if exists "Approved users can view song resources" on public.song_resources;
create policy "Approved users can view song resources"
  on public.song_resources for select
  to authenticated
  using (private.is_approved());

drop policy if exists "Song owners, editors, and admins can add resources" on public.song_resources;
create policy "Song owners, editors, and admins can add resources"
  on public.song_resources for insert
  to authenticated
  with check (
    private.is_admin_or_editor()
    or (
      private.is_approved()
      and exists (
        select 1 from public.songs s
        where s.id = song_id and s.created_by = (select auth.uid())
      )
    )
  );

drop policy if exists "Song owners, editors, and admins can update resources" on public.song_resources;
create policy "Song owners, editors, and admins can update resources"
  on public.song_resources for update
  to authenticated
  using (
    private.is_admin_or_editor()
    or (
      private.is_approved()
      and exists (
        select 1 from public.songs s
        where s.id = song_id and s.created_by = (select auth.uid())
      )
    )
  )
  with check (
    private.is_admin_or_editor()
    or (
      private.is_approved()
      and exists (
        select 1 from public.songs s
        where s.id = song_id and s.created_by = (select auth.uid())
      )
    )
  );

drop policy if exists "Song owners, editors, and admins can delete resources" on public.song_resources;
create policy "Song owners, editors, and admins can delete resources"
  on public.song_resources for delete
  to authenticated
  using (
    private.is_admin_or_editor()
    or (
      private.is_approved()
      and exists (
        select 1 from public.songs s
        where s.id = song_id and s.created_by = (select auth.uid())
      )
    )
  );

-- 7. Storage Bucket & Policies (Private bucket for choir assets)
insert into storage.buckets (id, name, public)
values ('song-resources', 'song-resources', false)
on conflict (id) do nothing;

drop policy if exists "Approved users can read song resources" on storage.objects;
create policy "Approved users can read song resources"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'song-resources' and private.is_approved());

drop policy if exists "Approved users can upload song resources" on storage.objects;
create policy "Approved users can upload song resources"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'song-resources' and private.is_approved());

drop policy if exists "Owners, editors, and admins can update song resources" on storage.objects;
create policy "Owners, editors, and admins can update song resources"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'song-resources'
    and (private.is_admin_or_editor() or owner = (select auth.uid()))
  )
  with check (
    bucket_id = 'song-resources'
    and (private.is_admin_or_editor() or owner = (select auth.uid()))
  );

drop policy if exists "Owners, editors, and admins can delete song resources" on storage.objects;
create policy "Owners, editors, and admins can delete song resources"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'song-resources'
    and (private.is_admin_or_editor() or owner = (select auth.uid()))
  );

-- 8. Realtime Publication
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'songs'
  ) then
    alter publication supabase_realtime add table public.songs;
  end if;
end $$;

-- ============================================================================
-- 9. Bootstrap First Admin (Run AFTER your first Google sign-in)
-- Replace 'your-email@gmail.com' with your actual Gmail address:
--
--   update public.profiles
--   set role = 'admin'
--   where email = 'your-email@gmail.com';
-- ============================================================================
