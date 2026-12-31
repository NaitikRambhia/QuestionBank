# Setup & Deployment

## 1. Database (Supabase)

1. Go to https://supabase.com and create a free account → **New project**.
   - Pick a region close to you, set a database password (save it).
2. In the project: **Project Settings → Database → Connection string**.
   - Choose **URI**, copy it. It looks like:
     `postgresql://postgres:[YOUR-PASSWORD]@db.xxxxxxxxxxxx.supabase.co:5432/postgres`
   - Replace `[YOUR-PASSWORD]` with the password you set (URL-encode special chars like `@` → `%40`).
3. Apply the schema. Easiest way: open **SQL Editor** in Supabase, paste the
   contents of `migrations/001_init.sql`, click **Run**.

## 2. Local `.env.local`

Copy `.env.example` to `.env.local` and fill in:

```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.YOUR_REF.supabase.co:5432/postgres
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Optional (for emailed links instead of copy/paste):

```
RESEND_API_KEY=re_xxxxxxxxxxxx
EMAIL_FROM="SAT Practice <onboarding@resend.dev>"
```

- Get a Resend key at https://resend.com/api-keys (free tier: 100 emails/day).
- `onboarding@resend.dev` can only send to *your own* verified email — fine for
  testing. To email students, verify a domain in Resend (or use any SMTP later).

## 3. Create your admin account

With `.env.local` in place:

```
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-strong-password' ADMIN_NAME='Your Name' npm run seed:admin
```

This creates (or resets) the admin login. You only do this once.

## 4. Run locally

```
npm run dev
```

Open http://localhost:3000 → sign in as admin → **Students → Add a student**.
The student gets a setup link (emailed if Resend is configured, otherwise shown
to you to copy). They set their own password — you never see it.

## 5. Deploy to Vercel

1. Push this repo to GitHub (or GitLab/Bitbucket).
2. Go to https://vercel.com → **Add New → Project** → import the repo.
3. In project settings → **Environment Variables**, add:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | your Supabase URI (same as local) |
   | `NEXT_PUBLIC_APP_URL` | `https://your-app-name.vercel.app` (your Vercel URL) |
   | `RESEND_API_KEY` | optional |
   | `EMAIL_FROM` | optional, e.g. `SAT Practice <you@yourdomain.com>` |

   Set them for **Production** (and Preview if you want).
4. Deploy. Vercel auto-detects Next.js — no build settings needed.
5. After deploy, run the admin seed **once** against the production DB. Easiest:
   locally with `DATABASE_URL` pointed at Supabase:

   ```
   DATABASE_URL='postgresql://...' ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='...' npm run seed:admin
   ```

   (Do NOT commit `.env.local` — it's gitignored.)

## 6. Monthly cost

- Vercel Hobby: $0
- Supabase Free: $0 (500 MB DB, pauses after 1 week of inactivity — fine for this)
- Resend Free: $0 (100 emails/day)
- Domain (optional): ~$12/yr

**Total: ~$0/mo** until you outgrow free tiers.

## Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | local dev server |
| `npm test` | unit tests (grading, token logic) |
| `npm run lint` / `npm run build` | checks |
| `npm run seed:admin` | create/reset admin (needs env vars) |

## Where things live

- Schema/migrations: `migrations/`
- Auth/session logic: `src/lib/auth.ts`
- Server actions (login, students, etc.): `src/app/actions.ts`
- Pages: `src/app/`
