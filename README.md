# Loom

A private photo website for a small circle of friends and family. Each person only sees their own photos.

## Scan to open Loom

<img src="docs/loom-qr.png" alt="QR code to open Loom" width="260">

https://loom-memories.vercel.app

## Photo uploads

Photos are compressed in the browser before upload: the longest side is at most 2048 pixels and the
file is usually about 500 KB or less. An upload is never bigger than the original, photos stay the
right way up, and location details are removed. Photos uploaded earlier are not changed.

## Run it on your computer

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The service worker (install, offline, notifications)
runs only in a production build: `npm run build` then `npm start`.

## Environment variables

Copy `.env.example` to `.env.local` and paste your values. `.env.local` is ignored by git.

## Supabase

1. SQL Editor: run `supabase/schema.sql` (tables, security rules, photo bucket, signup trigger).
2. Authentication → URL Configuration: set **Site URL** to your live address and add
   `http://localhost:3000/**` and `https://YOUR-SITE.vercel.app/**` under **Redirect URLs**.
3. Email: Supabase's built-in email sender is heavily limited and only delivers to your own team.
   Either turn off **Confirm email** (Authentication → Sign In / Providers → Email), or add your own
   SMTP server. Password reset emails need your own SMTP server to reach other people.

## Deploy on Vercel

1. Push this project to GitHub.
2. vercel.com → Add New → Project → import the repository.
3. Add the environment variables, then Deploy.
4. Put the live address into Supabase (step 2 above).

## Birthday notifications

1. `node scripts/make-vapid-keys.mjs`, add the three lines to `.env.local` and Vercel, redeploy.
2. Run `supabase/birthdays.sql` in the SQL Editor after putting your `CRON_SECRET` in its last statement.
3. Each person: Settings → Birthday notification → Turn on. On iPhone, add the site to the home
   screen first and open it from there.

`vercel.json` runs the check daily at 02:30 UTC (about 8 am in India).

## Trash

Run `supabase/trash.sql` once in the SQL Editor before using this version. Deleted photos stay in Trash
(menu → Trash) until deleted forever. Deleting a whole folder skips Trash.

## About folder passwords

A folder password locks the folder inside the app. Photos are protected between accounts by Supabase
security rules; anyone who knows your account password can still reach your own files.
