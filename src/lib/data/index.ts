import "server-only";
import { backendMode } from "../config";
import type { DataStore } from "./store";
import { DemoStore } from "./demo-store";

let demo: DemoStore | null = null;

/** The active data backend for this request. */
export async function getStore(): Promise<DataStore> {
  if (backendMode() === "supabase") {
    const { SupabaseStore } = await import("./supabase-store");
    return SupabaseStore.forRequest();
  }
  demo ??= new DemoStore();
  return demo;
}
