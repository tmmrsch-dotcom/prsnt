import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/auth/auth-forms";
import { getCurrentUserId } from "@/lib/auth";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  if (await getCurrentUserId()) redirect("/dashboard");
  return (
    <>
      <h1 className="font-display text-4xl font-black tracking-tight">Start your wishlist.</h1>
      <p className="mt-3 mb-8 text-mute">Free, quick and no unnecessary questions.</p>
      <SignUpForm next={typeof next === "string" ? next : undefined} />
    </>
  );
}
