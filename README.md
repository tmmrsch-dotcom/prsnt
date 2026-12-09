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

- **Supabase**: set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and run the migrations in `supabase/migrations` in order (`0001`, `0002`). Auth, Postgres (with Row Level Security) and Storage switch on automatically.
- **Mollie Connect** (preferred for launch): set `MOLLIE_API_KEY` and ask Mollie to enable Connect for Marketplaces (and delayed routing). Contributions are routed to the recipient with gift day as release date, so PRSNT never holds the money; the optional tip stays with PRSNT. Webhook: `/api/webhooks/mollie` (set automatically per payment). Have the money flow checked once by a fintech lawyer.
- **Gift day**: set `CRON_SECRET`. `vercel.json` runs `/api/cron/gift-day` daily and applies each list's rules once its date has come.
- **Stripe** (alternative): set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`, and point a webhook at `/api/webhooks/stripe` (`checkout.session.*` events). Card details never touch PRSNT.

## Architecture

| Area | Where | Demo vs production |
| --- | --- | --- |
| Data | `src/lib/data/store.ts` (interface) | `demo-store.ts` (JSON) / `supabase-store.ts` |
| Auth | `src/lib/auth` | signed cookie / Supabase Auth |
| Payments | `src/lib/payments` | `demo.ts` / `mollie.ts` (Connect, preferred) / `stripe.ts` |
| Surprise mode | `src/lib/surprise.ts` | what the recipient sees before gift day (also enforced in RLS, `0002`) |
| Gift day (shortfall + leftover rules) | `src/lib/settlement.ts`, `src/lib/giftday.ts` | pure plan, run by the recipient or the daily cron |
| Themes | `src/lib/themes.ts` | skin + default copy per occasion; wedding marked premium (free at launch) |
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
