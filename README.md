# PRSNT

**More than a present.** Create a wishlist, share it with the people you love, and make bigger wishes possible together: a little from everyone, a lot for someone.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no environment variables PRSNT runs in **demo mode**: a local JSON database in `./.data`, seeded with example wishlists, and demo payments (no money moves). Demo login: `emma@prsnt.demo` / `prsnt-demo`.

## Production setup

Copy `.env.example` to `.env.local`.

- **Supabase**: set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and run `supabase/migrations/0001_prsnt_schema.sql`. Auth, Postgres (with Row Level Security) and Storage switch on automatically.
- **Stripe**: set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`, and point a webhook at `/api/webhooks/stripe` (`checkout.session.*` events). Card details never touch PRSNT.

## Architecture

| Area | Where | Demo vs production |
| --- | --- | --- |
| Data | `src/lib/data/store.ts` (interface) | `demo-store.ts` (JSON) / `supabase-store.ts` |
| Auth | `src/lib/auth` | signed cookie / Supabase Auth |
| Payments | `src/lib/payments` | `demo.ts` / `stripe.ts` |
| Purchase & delivery | `src/lib/purchasing.ts` | simulated / future retailer APIs |
| Smart Wishlist (URL recognition) | `src/lib/products/recognizer.ts` | shop detection only, pluggable recognizers |
| Affiliates | `src/lib/affiliates` | provider registry, nothing hardcoded |
| Dynamic pricing | `src/lib/pricing.ts` | target follows price while a wish is open |
| Schema + RLS | `supabase/migrations` | |

Brand tokens and logo come from the PRSNT brand kit (`brand/tokens.json`).

## Quick online preview (Vercel)

1. Go to https://vercel.com/new and sign in with GitHub.
2. Import the `prsnt` repository and click **Deploy**. No settings needed.

Without Supabase, the preview runs in demo mode with temporary storage, so data can reset now and then. Add the Supabase variables for a persistent version.
