-- Birthday notifications. Run after schema.sql, in the Supabase SQL Editor.
-- Safe to run again.

alter table public.profiles add column if not exists timezone text not null default 'Asia/Kolkata';

-- Holds only a fingerprint of CRON_SECRET. Nobody can read it through the website.
create table if not exists public.cron_config (
  id integer primary key default 1 check (id = 1),
  secret_hash text not null
);
alter table public.cron_config enable row level security;
revoke all on public.cron_config from anon, authenticated;

-- Returns push subscriptions of people whose birthday is today (in their own timezone),
-- and only to a caller that knows CRON_SECRET.
create or replace function public.birthday_targets(p_secret text)
returns table (subscription jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  with people as (
    select
      p.birthday,
      p.push_subscription,
      (now() at time zone coalesce(
        (select z.name from pg_catalog.pg_timezone_names z where z.name = p.timezone),
        'UTC'
      ))::date as today
    from public.profiles p
    where p.birthday is not null
      and jsonb_typeof(p.push_subscription) = 'array'
      and exists (
        select 1 from public.cron_config c
        where c.secret_hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
      )
  )
  select s.value
  from people
  cross join lateral jsonb_array_elements(people.push_subscription) as s(value)
  where to_char(people.birthday, 'MM-DD') = to_char(people.today, 'MM-DD')
     -- Feb 29 birthdays get Feb 28 in other years.
     or (
       to_char(people.birthday, 'MM-DD') = '02-29'
       and to_char(people.today, 'MM-DD') = '02-28'
       and to_char(people.today + 1, 'MM-DD') = '03-01'
     );
$$;

revoke all on function public.birthday_targets(text) from public;
grant execute on function public.birthday_targets(text) to anon, authenticated;

-- LAST STEP: replace PASTE_YOUR_CRON_SECRET below with your CRON_SECRET, then run.
-- Do not save your secret into this file.
insert into public.cron_config (id, secret_hash)
values (1, encode(sha256(convert_to('PASTE_YOUR_CRON_SECRET', 'UTF8')), 'hex'))
on conflict (id) do update set secret_hash = excluded.secret_hash;
