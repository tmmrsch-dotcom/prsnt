import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LogInForm } from "@/components/auth/auth-forms";
import { getCurrentUserId } from "@/lib/auth";
import { backendMode } from "@/lib/config";
import { DEMO_LOGIN } from "@/lib/data/demo-seed";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  if (await getCurrentUserId()) redirect(typeof next === "string" ? next : "/dashboard");
  return (
    <>
      <h1 className="font-display text-4xl font-black tracking-tight">Welcome back.</h1>
      <p className="mt-3 mb-8 text-mute">Log in to see your wishlists and everyone who chipped in.</p>
      <LogInForm next={typeof next === "string" ? next : undefined} demo={backendMode() === "demo" ? DEMO_LOGIN : undefined} />
    </>
  );
}
