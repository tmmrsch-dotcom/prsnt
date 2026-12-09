import type { Metadata } from "next";
import Link from "next/link";
import { Bell, CalendarHeart, Gift, Heart, PartyPopper, TrendingDown, TrendingUp, Truck } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { getStore } from "@/lib/data";
import { EmptyState } from "@/components/ui/empty-state";
import { timeAgo } from "@/lib/dates";
import { cn } from "@/lib/cn";
import type { NotificationType } from "@/lib/data/types";
import { MarkRead } from "./mark-read";
import { maskNotification } from "@/lib/surprise";

export const metadata: Metadata = { title: "Activity" };

const ICONS: Record<NotificationType, { icon: typeof Bell; bg: string }> = {
  contribution_received: { icon: Gift, bg: "bg-butter" },
  wish_fulfilled: { icon: PartyPopper, bg: "bg-tomato text-white" },
  price_dropped: { icon: TrendingDown, bg: "bg-cobalt text-white" },
  price_increased: { icon: TrendingUp, bg: "bg-orange" },
  order_update: { icon: Truck, bg: "bg-lavender" },
  gift_day: { icon: CalendarHeart, bg: "bg-cobalt text-white" },
  thank_you: { icon: Heart, bg: "bg-tomato text-white" },
};

export default async function NotificationsPage() {
  const profile = await requireProfile();
  const store = await getStore();
  const [raw, wishlists] = await Promise.all([store.listNotifications(profile.id, 60), store.listWishlistSummaries(profile.id)]);
  // Never spoil a surprise: rewrite chips on lists that are still hidden from the recipient.
  const notifications = raw.map((n) => maskNotification(n, wishlists));
  const unread = notifications.some((n) => !n.readAt);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-4xl font-black tracking-tight">Activity</h1>
      <p className="mt-2 text-mute">Every chip, every fulfilled wish.</p>
      {unread && <MarkRead />}
      {notifications.length === 0 ? (
        <EmptyState className="mt-8" icon="🔔" title="All quiet for now" body="When someone chips in on one of your wishes, you’ll see it here first." />
      ) : (
        <ul className="mt-8 space-y-2">
          {notifications.map((n) => {
            const s = ICONS[n.type];
            const slug = n.data.wishlistSlug as string | undefined;
            const itemId = n.data.itemId as string | undefined;
            const listId = n.data.wishlistId as string | undefined;
            const href =
              n.type === "wish_fulfilled" && slug && itemId ? `/w/${slug}/fulfilled/${itemId}` : n.type === "gift_day" && listId ? `/dashboard/wishlists/${listId}#gift-day` : slug ? `/w/${slug}` : "#";
            return (
              <li key={n.id}>
                <Link href={href} className={cn("flex gap-4 rounded-card p-4 transition hover:bg-white", !n.readAt ? "bg-white shadow-soft" : "")}>
                  <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", s.bg)}>
                    <s.icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{n.title}</p>
                    {n.body && <p className="mt-0.5 text-sm text-ink/70">“{n.body}”</p>}
                    <p className="mt-1 text-xs text-mute">{timeAgo(n.createdAt)}</p>
                  </div>
                  {!n.readAt && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-tomato" aria-label="New" />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
