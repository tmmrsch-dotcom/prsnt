import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/data";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { WishlistCard } from "@/components/wishlist-card";

export async function generateMetadata({ params }: PageProps<"/u/[username]">): Promise<Metadata> {
  const { username } = await params;
  const p = await (await getStore()).getProfileByUsername(username);
  return { title: p ? `${p.displayName} (@${p.username})` : "Profile not found" };
}

export default async function ProfilePage({ params }: PageProps<"/u/[username]">) {
  const { username } = await params;
  const store = await getStore();
  const profile = await store.getProfileByUsername(username);
  if (!profile) notFound();
  const lists = await store.listPublicWishlistSummaries(profile.id);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12 sm:px-8">
        <div className="flex items-center gap-5">
          <Avatar name={profile.displayName} src={profile.avatarUrl} className="size-20 text-2xl ring-[3px] ring-ink ring-offset-4 ring-offset-cream" />
          <div>
            <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl">{profile.displayName}</h1>
            <p className="text-mute">@{profile.username}</p>
          </div>
        </div>
        {profile.bio && <p className="mt-5 max-w-xl text-lg">{profile.bio}</p>}
        <hr className="mt-10 border-t-2 border-ink" />
        {lists.length === 0 ? (
          <EmptyState className="mt-10" icon="🎁" title="No public wishlists" body={`${profile.displayName.split(" ")[0]} shares their wishlists by link.`} />
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {lists.map((w) => <WishlistCard key={w.id} wishlist={w} href={`/w/${w.slug}`} />)}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
