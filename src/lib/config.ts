import "server-only";

/**
 * Runtime mode detection. PRSNT runs in one of two modes:
 *  - "supabase": real auth, Postgres + RLS, Supabase Storage
 *  - "demo":     everything works locally with a JSON database in ./.data
 *
 * Payments are independent: Mollie Connect when MOLLIE_API_KEY is set (preferred:
 * iDEAL, money held for the recipient until gift day), Stripe when
 * STRIPE_SECRET_KEY is set, demo otherwise.
 * Secrets are only read here, on the server. Never import this from client code.
 */
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  mollieApiKey: process.env.MOLLIE_API_KEY ?? "",
  cronSecret: process.env.CRON_SECRET ?? "",
  sessionSecret: process.env.PRSNT_SESSION_SECRET ?? "prsnt-demo-session-secret-change-me",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
};

export type BackendMode = "supabase" | "demo";
export type PaymentMode = "mollie" | "stripe" | "demo";

export function backendMode(): BackendMode {
  return env.supabaseUrl && env.supabaseAnonKey && env.supabaseServiceRoleKey ? "supabase" : "demo";
}

export function paymentMode(): PaymentMode {
  if (env.mollieApiKey) return "mollie";
  return env.stripeSecretKey ? "stripe" : "demo";
}
