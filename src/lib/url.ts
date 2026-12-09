import "server-only";
import { headers } from "next/headers";
import { env } from "./config";

/** Absolute origin of the current request (falls back to NEXT_PUBLIC_APP_URL). */
export async function requestOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return env.appUrl;
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}
