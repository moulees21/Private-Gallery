-- Private Gallery database setup.
-- Paste this whole file into the Supabase SQL Editor and click Run.
-- Safe to run again: it skips objects that already exist.

-- Profiles: one row per signed-in person. id matches their auth user.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  birthday date,
  theme text not null default 'midnight-calm',
  push_subscription jsonb
);

-- Folders belong to one person. password_hash stays null until they set a password.
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  emoji text not null check (char_length(emoji) between 1 and 16),
  password_hash text,
  is_default boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Photos point at a file in the private Storage bucket.
create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  folder_id uuid not null references public.folders (id) on delete cascade,
  storage_path text not null,
  is_favourite boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, storage_path)
);

-- One private note per photo. Only the owner can read it.
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null unique references public.photos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null default '',
  note_date date,
  created_at timestamptz not null default now()
);

create index if not exists folders_user_id_idx on public.folders (user_id, sort_order);
create index if not exists photos_user_folder_idx on public.photos (user_id, folder_id, created_at desc);
create index if not exists notes_user_id_idx on public.notes (user_id);

alter table public.profiles enable row level security;
alter table public.folders enable row level security;
alter table public.photos enable row level security;
alter table public.notes enable row level security;

-- A person can only touch rows that belong to them.
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_delete_own" on public.profiles;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "profiles_delete_own" on public.profiles
  for delete to authenticated
  using (id = (select auth.uid()));

drop policy if exists "folders_select_own" on public.folders;
drop policy if exists "folders_insert_own" on public.folders;
drop policy if exists "folders_update_own" on public.folders;
drop policy if exists "folders_delete_own" on public.folders;

create policy "folders_select_own" on public.folders
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "folders_insert_own" on public.folders
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "folders_update_own" on public.folders
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "folders_delete_own" on public.folders
  for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "photos_select_own" on public.photos;
drop policy if exists "photos_insert_own" on public.photos;
drop policy if exists "photos_update_own" on public.photos;
drop policy if exists "photos_delete_own" on public.photos;

create policy "photos_select_own" on public.photos
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "photos_insert_own" on public.photos
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.folders
      where folders.id = photos.folder_id
        and folders.user_id = (select auth.uid())
    )
  );

create policy "photos_update_own" on public.photos
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.folders
      where folders.id = photos.folder_id
        and folders.user_id = (select auth.uid())
    )
  );

create policy "photos_delete_own" on public.photos
  for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "notes_select_own" on public.notes;
drop policy if exists "notes_insert_own" on public.notes;
drop policy if exists "notes_update_own" on public.notes;
drop policy if exists "notes_delete_own" on public.notes;

create policy "notes_select_own" on public.notes
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "notes_insert_own" on public.notes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.photos
      where photos.id = notes.photo_id
        and photos.user_id = (select auth.uid())
    )
  );

create policy "notes_update_own" on public.notes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.photos
      where photos.id = notes.photo_id
        and photos.user_id = (select auth.uid())
    )
  );

create policy "notes_delete_own" on public.notes
  for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.profiles from anon;
revoke all on public.folders from anon;
revoke all on public.photos from anon;
revoke all on public.notes from anon;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.folders to authenticated;
grant select, insert, update, delete on public.photos to authenticated;
grant select, insert, update, delete on public.notes to authenticated;

-- When someone signs up, create their profile and the three starter folders.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, birthday, theme)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'birthday', '')::date,
    'midnight-calm'
  );

  insert into public.folders (user_id, name, emoji, is_default, sort_order)
  values
    (new.id, 'Friends', '👥', true, 0),
    (new.id, 'Solo Photos', '📷', true, 1),
    (new.id, 'Private Photos', '❤️', true, 2);

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Private photo bucket. Files live at user_id/folder_id/filename.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'photos',
  'photos',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "photos_storage_select_own" on storage.objects;
drop policy if exists "photos_storage_insert_own" on storage.objects;
drop policy if exists "photos_storage_update_own" on storage.objects;
drop policy if exists "photos_storage_delete_own" on storage.objects;

create policy "photos_storage_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'photos'
    and split_part(name, '/', 1) = (select auth.uid()::text)
  );

create policy "photos_storage_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'photos'
    and split_part(name, '/', 1) = (select auth.uid()::text)
  );

create policy "photos_storage_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'photos'
    and split_part(name, '/', 1) = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'photos'
    and split_part(name, '/', 1) = (select auth.uid()::text)
  );

create policy "photos_storage_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'photos'
    and split_part(name, '/', 1) = (select auth.uid()::text)
  );

-- Lets the website check setup without exposing anyone's photos.
create or replace function public.gallery_is_ready()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = 'profiles'
    )
    and exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = 'folders'
    )
    and exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = 'photos'
    )
    and exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = 'notes'
    )
    and exists (
      select 1 from storage.buckets
      where id = 'photos' and public = false
    );
$$;

revoke all on function public.gallery_is_ready() from public;
grant execute on function public.gallery_is_ready() to anon, authenticated;
