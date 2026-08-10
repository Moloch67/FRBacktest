# Deploying

The app is a static bundle plus Supabase, so there's no server to run. Any
static host works; Vercel is the least fuss and gives you a free subdomain.

## 1. Push to GitHub

```bash
git add -A
git commit -m "FRBacktest with auth, journal, and challenge mode"
```

Create an empty repo on github.com (private is fine), then:

```bash
git remote add origin https://github.com/YOUR-USERNAME/frbacktest.git
git branch -M main
git push -u origin main
```

`.env.local` is gitignored and will not be pushed — that's intentional. The keys
go into the host instead.

## 2. Deploy on Vercel

1. Sign in at [vercel.com](https://vercel.com) with GitHub.
2. **Add New → Project**, pick the repo, click **Import**.
3. It detects Vite automatically. Before deploying, open **Environment
   Variables** and add both:

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | `https://wvczdtophefiovlrxyok.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | your `sb_publishable_…` key |

4. **Deploy**. About a minute later you get a URL like
   `frbacktest-a1b2c3.vercel.app`.

These must be set *before* the build. Vite inlines `VITE_*` variables into the
bundle at build time, so adding them afterwards requires a redeploy.

Every push to `main` redeploys automatically.

## 3. Point Supabase at the live URL

**This step is not optional** — sign-up confirmation and password-reset emails
link back to whatever is configured here, and they'll send your users to
localhost otherwise.

In the Supabase dashboard → **Authentication → URL Configuration**:

- **Site URL**: your Vercel URL
- **Redirect URLs**: add both your Vercel URL and `http://localhost:5173` so
  local development keeps working

## Alternatives

**Netlify** — same flow, `netlify.toml` is already committed. Drag-and-drop the
`dist/` folder works too, but then you're building locally every time.

**Firebase Hosting** (the Google option) — free, needs the CLI:

```bash
npm install -g firebase-tools && firebase login && firebase init hosting
```

Set the public directory to `dist`, answer **yes** to "configure as a
single-page app" (that's the equivalent of the rewrite rule above), then
`npm run build && firebase deploy`. Note there's no build step on their side, so
you deploy from your machine each time and the env vars come from your local
`.env.local`.

**Cloudflare Pages** — also free and fast. Build command `npm run build`, output
directory `dist`.

## Things to know before sharing the link

- **The free Supabase project pauses after ~7 days of no activity.** If nobody
  touches it for a week, the first visitor hits errors until you restore it from
  the dashboard. Worth checking before you send the link around.
- **The anon key is in the public bundle.** That's by design — row level
  security is what protects the data, not key secrecy. Never put the
  `service_role` key in a `VITE_` variable; it would bypass every policy.
- **Email confirmation.** If you turned it off for testing, turn it back on
  before real users sign up (Authentication → Sign In / Providers → Email).
  Supabase's built-in mailer is rate-limited to a handful of messages per hour;
  for real traffic you'll need to connect an SMTP provider (Resend, Postmark).
- **The market data is synthetic.** Testers will be trading generated candles,
  not real history. Worth saying up front so nobody reads meaning into results.
- **Paid plans aren't purchasable.** Everyone lands on Free; you promote people
  manually from `/admin`.
