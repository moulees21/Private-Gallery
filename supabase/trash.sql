-- Trash for photos. Run after schema.sql, in the Supabase SQL Editor.
-- Safe to run again. It changes no existing photo.

-- Empty means the photo is live. A time means it is in Trash since then.
alter table public.photos add column if not exists deleted_at timestamptz;

create index if not exists photos_trash_idx on public.photos (user_id, deleted_at)
  where deleted_at is not null;

-- Tells the website about the new column straight away.
notify pgrst, 'reload schema';
