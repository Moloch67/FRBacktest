# Backend setup

Auth, plans, and roles run on [Supabase](https://supabase.com) (hosted Postgres +
auth). The free tier covers 500 MB of database and 50,000 monthly active users;
free projects pause after ~1 week of no traffic and restore with one click.

Takes about ten minutes.

## 1. Create the project

1. Sign up at [supabase.com](https://supabase.com) and create a new project.
2. Pick a region near your users and save the database password somewhere safe.
3. Wait for provisioning (~2 min).

## 2. Run the schema

In the dashboard: **SQL Editor → New query**. Paste in `supabase/schema.sql` and
click **Run**. It's every migration concatenated, and it's idempotent — re-run it
whenever a new migration lands and it'll apply just the new parts.

The individual migrations, if you'd rather run them one at a time:

1. `0001_init.sql` — profiles, roles, plans, RLS, the signup trigger.
2. `0002_plan_limits.sql` — server-side enforcement of which markets and how many
   saved sessions each plan gets.
3. `0003_journal.sql` — journal entries, restorable session state, journal caps.

## 3. Point the app at it

**Project Settings → API**, copy the Project URL and the `anon` `public` key:

```bash
cp .env.example .env.local
```

Fill in both values and restart the dev server. The `anon` key is meant to be
public — row level security is what protects the data. The `service_role` key
must never go in this file.

## 4. Auth settings

**Authentication → Providers → Email** is on by default.

- **Confirm email** on (default) means new users get a confirmation link before
  they can sign in. Good for production; turn it off while testing so signup
  logs you straight in.
- **Authentication → URL Configuration → Site URL**: set to
  `http://localhost:5173` for dev, and add your production URL when you deploy.
  Password reset links break without this.

## 5. Make yourself an admin

Sign up through the app first, then in the SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Refresh, and the **Admin** item appears in the sidebar. From there you can set
anyone's plan and promote other admins.

## How the pieces fit

| Thing | Where |
| --- | --- |
| Tables, RLS, signup trigger | `supabase/migrations/` |
| Supabase client | `src/lib/supabase.ts` |
| Session + profile state | `src/store/authStore.ts` |
| What each plan unlocks (UI) | `src/config/plans.ts` |
| What each plan unlocks (enforced) | `supabase/migrations/0002_plan_limits.sql` |
| Route guards | `src/components/Auth/` |
| Admin panel | `src/pages/AdminPage.tsx` |
| Journal | `src/pages/JournalPage.tsx`, `src/store/journalStore.ts` |
| Save/load sessions | `src/components/Sessions/SessionBar.tsx` |

Every user gets a row in `profiles` with `plan` (`free` / `pro` / `elite`) and
`role` (`user` / `admin`). The signup trigger creates it server-side, and the RLS
policy on updates blocks users from changing their own `plan` or `role` — only an
admin (or later, the payment webhook) can.

## Changing what's free

Edit `src/config/plans.ts` for the UI, and the `plan_markets` / `plan_limits`
tables in `0002_plan_limits.sql` for the enforcement. Keep the two in sync — the
TS file decides what users *see*, the database decides what they can actually
*do*.

## When you add payments

1. Stripe products/prices for Pro and Elite.
2. A Supabase Edge Function receiving the Stripe webhook, using the
   `service_role` key to `update public.profiles set plan = ..., plan_expires_at
   = ...` on `checkout.session.completed` and subscription updates.
3. Wire the buttons in `src/pages/UpgradePage.tsx` to Stripe Checkout.

Nothing else has to change — `plan_expires_at` is already honoured by both the
app (`effectivePlan`) and the database trigger, so a lapsed subscription falls
back to free automatically.
