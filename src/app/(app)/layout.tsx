import { AppNav } from "@/components/app/app-nav";
import { requireProfile } from "@/lib/auth";
import { getStore } from "@/lib/data";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const profile = await requireProfile();
  const unread = (await (await getStore()).listNotifications(profile.id, 50)).filter((n) => !n.readAt).length;
  return (
    <div className="min-h-dvh pb-24 md:pb-10">
      <AppNav name={profile.displayName} avatarUrl={profile.avatarUrl} unread={unread} />
      <main className="mx-auto max-w-6xl px-5 pt-8 sm:px-8 sm:pt-12">{children}</main>
    </div>
  );
}
