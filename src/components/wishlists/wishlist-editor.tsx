"use client";

import Link from "next/link";
import { useCallback, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, CalendarDays, ExternalLink, Globe, Link2, Lock, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { addItemAction, deleteItemAction, updateItemAction } from "@/app/actions/items";
import { deleteWishlistAction, updateWishlistAction } from "@/app/actions/wishlists";
import { Modal } from "@/components/ui/modal";
import { Button, ButtonLink } from "@/components/ui/button";
import { ChipProgress } from "@/components/ui/chip-progress";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ProductImage } from "@/components/product-image";
import { useToast } from "@/components/ui/toast";
import { ItemForm } from "./item-form";
import { WishlistForm } from "./wishlist-form";
import { ShareBar } from "./share-bar";
import type { ItemWithProduct, WishlistWithItems } from "@/lib/data/types";
import { formatMoney, remainingCents } from "@/lib/money";
import { OCCASION_STYLE, occasionLabel } from "@/lib/occasions";
import { countdown } from "@/lib/dates";
import { cn } from "@/lib/cn";

const VIS = { public: { icon: Globe, label: "Public" }, link: { icon: Link2, label: "Anyone with the link" }, private: { icon: Lock, label: "Private" } };

export function WishlistEditor({
  wishlist,
  shareUrl,
  justCreated,
  hidden = false,
  giftDay,
}: {
  wishlist: WishlistWithItems;
  shareUrl: string;
  justCreated: boolean;
  /** Surprise mode: show no progress at all. */
  hidden?: boolean;
  giftDay?: React.ReactNode;
}) {
  const [adding, setAdding] = useState(justCreated);
  const [addKey, setAddKey] = useState(0);
  const [editing, setEditing] = useState<ItemWithProduct | null>(null);
  const [editingList, setEditingList] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, startDelete] = useTransition();
  const toast = useToast();
  const style = OCCASION_STYLE[wishlist.occasionId] ?? OCCASION_STYLE.other;
  const Vis = VIS[wishlist.visibility];

  const totals = wishlist.items.reduce((acc, i) => ({ raised: acc.raised + i.fundedCents, target: acc.target + i.targetCents }), { raised: 0, target: 0 });

  const closeAdd = useCallback(() => setAdding(false), []);
  const onAdded = useCallback(() => {
    setAdding(false);
    toast("Wish added 🎁", "success");
  }, [toast]);
  const onEdited = useCallback(() => {
    setEditing(null);
    toast("Saved", "success");
  }, [toast]);
  const onListSaved = useCallback(() => {
    setEditingList(false);
    toast("Wishlist updated", "success");
  }, [toast]);

  return (
    <div>
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-mute hover:text-ink">
        <ArrowLeft className="size-4" /> All wishlists
      </Link>

      {/* Header */}
      <section className="mt-4 overflow-hidden rounded-[28px] bg-white shadow-soft">
        <div className={cn("relative h-36 sm:h-48", !wishlist.coverImageUrl && style.bg)}>
          {wishlist.coverImageUrl ? <ProductImage src={wishlist.coverImageUrl} alt="" className="absolute inset-0" /> : <span className="absolute right-6 bottom-2 text-7xl">{style.emoji}</span>}
        </div>
        <div className="p-5 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className={cn("rounded-chip px-3 py-1 text-xs font-bold", style.bg, style.fg)}>{style.emoji} {occasionLabel(wishlist.occasionId)}</span>
                {wishlist.eventDate && <span className="inline-flex items-center gap-1 text-mute"><CalendarDays className="size-4" /> {countdown(wishlist.eventDate)}</span>}
                <span className="inline-flex items-center gap-1 text-mute"><Vis.icon className="size-4" /> {Vis.label}</span>
              </div>
              <h1 className="mt-3 font-display text-3xl leading-tight font-black tracking-tight sm:text-4xl">{wishlist.title}</h1>
              {wishlist.description && <p className="mt-2 max-w-2xl text-ink/70">{wishlist.description}</p>}
            </div>
            <div className="flex shrink-0 gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditingList(true)}><Pencil className="size-4" /> Edit</Button>
              <ButtonLink href={`/w/${wishlist.slug}`} variant="dark" size="sm" target="_blank"><ExternalLink className="size-4" /> View</ButtonLink>
            </div>
          </div>
          {wishlist.visibility !== "private" ? (
            <ShareBar url={shareUrl} title={wishlist.title} className="mt-6" />
          ) : (
            <p className="mt-6 rounded-2xl bg-oat/60 px-4 py-3 text-sm"><Lock className="mr-1 inline size-4" /> This wishlist is private. Change who can see it under <button className="font-semibold underline" onClick={() => setEditingList(true)}>Edit</button> to share it.</p>
          )}
        </div>
      </section>

      {/* Items */}
      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold">Wishes</h2>
            {wishlist.items.length > 0 && (
              <p className="text-sm text-mute tabular">
                {hidden ? "🤫 Surprise mode: you’ll see the progress on the big day." : `${formatMoney(totals.raised)} raised of ${formatMoney(totals.target)}`}
              </p>
            )}
          </div>
          {wishlist.items.length > 0 && (
            <Button size="md" onClick={() => { setAddKey((k) => k + 1); setAdding(true); }}><Plus className="size-4" strokeWidth={3} /> Add a wish</Button>
          )}
        </div>

        {wishlist.items.length === 0 ? (
          <EmptyState
            className="mt-6"
            icon="✨"
            title="What would you love?"
            body="Add your first wish from any webshop: paste the link, add a price and a photo."
            action={<Button size="lg" onClick={() => { setAddKey((k) => k + 1); setAdding(true); }}><Plus className="size-5" /> Add your first wish</Button>}
          />
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence initial={false}>
              {wishlist.items.map((item) => (
                <motion.li key={item.id} id={`item-${item.id}`} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}>
                  <OwnerItemCard item={item} onEdit={() => setEditing(item)} hidden={hidden} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      {giftDay}

      {/* Modals */}
      <Modal open={adding} onClose={closeAdd} label="Add a wish">
        <div className="p-6 sm:p-8">
          <h2 className="font-display text-2xl font-black">Add a wish</h2>
          <p className="mt-1 mb-6 text-sm text-mute">To {wishlist.title}</p>
          <ItemForm key={addKey} action={addItemAction.bind(null, wishlist.id)} onSaved={onAdded} />
        </div>
      </Modal>

      <Modal open={!!editing} onClose={() => setEditing(null)} label="Edit wish">
        {editing && (
          <div className="p-6 sm:p-8">
            <h2 className="mb-6 font-display text-2xl font-black">Edit wish</h2>
            <ItemForm key={editing.id} initial={editing} action={updateItemAction.bind(null, editing.id)} onSaved={onEdited} />
          </div>
        )}
      </Modal>

      <Modal open={editingList} onClose={() => { setEditingList(false); setConfirmDelete(false); }} label="Edit wishlist">
        <div className="p-6 sm:p-8">
          <h2 className="mb-6 font-display text-2xl font-black">Edit wishlist</h2>
          <WishlistForm action={updateWishlistAction.bind(null, wishlist.id)} initial={wishlist} submitLabel="Save changes" onSaved={onListSaved} />
          <div className="mt-8 border-t border-ink/10 pt-6">
            {!confirmDelete ? (
              <button className="inline-flex items-center gap-2 text-sm font-semibold text-tomato-dark" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="size-4" /> Delete this wishlist
              </button>
            ) : (
              <div className="rounded-2xl bg-tomato/10 p-4">
                <p className="text-sm font-semibold">Delete “{wishlist.title}” and all its wishes?</p>
                {totals.raised > 0 && !hidden && <p className="mt-1 text-sm text-ink/70">People already contributed {formatMoney(totals.raised)}. In demo mode this is removed too.</p>}
                <div className="mt-3 flex gap-2">
                  <Button size="sm" loading={deleting} onClick={() => startDelete(() => deleteWishlistAction(wishlist.id))}>Yes, delete</Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}

function OwnerItemCard({ item, onEdit, hidden }: { item: ItemWithProduct; onEdit: () => void; hidden: boolean }) {
  const [menu, setMenu] = useState(false);
  const [removing, startRemove] = useTransition();
  const toast = useToast();
  const done = item.fundedCents >= item.targetCents;
  const remove = () =>
    startRemove(async () => {
      const res = await deleteItemAction(item.id);
      setMenu(false);
      toast(res.ok ? "Wish removed" : res.error ?? "Couldn’t remove it", res.ok ? "default" : "error");
    });

  return (
    <div className={cn("relative flex h-full flex-col rounded-card border-2 p-3", done ? "border-cobalt bg-cobalt text-cream" : "border-oat bg-white")}>
      <ProductImage src={item.product.imageUrl} alt={item.product.title} className="aspect-[4/3] rounded-2xl" />
      {done && <Badge tone="butter" className="absolute top-5 left-5 -rotate-4">Wish come true!</Badge>}
      <div className="absolute top-5 right-5">
        <button onClick={() => setMenu((m) => !m)} className="grid size-9 place-items-center rounded-full bg-white/90 text-ink shadow-soft backdrop-blur" aria-label="Wish options" aria-expanded={menu}>
          <MoreHorizontal className="size-5" />
        </button>
        <AnimatePresence>
          {menu && (
            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute right-0 z-10 mt-2 w-44 overflow-hidden rounded-2xl bg-white text-sm text-ink shadow-lift">
              <button onClick={() => { setMenu(false); onEdit(); }} className="flex w-full items-center gap-2 px-4 py-3 hover:bg-cream"><Pencil className="size-4" /> Edit</button>
              <a href={item.product.url} target="_blank" rel="noopener noreferrer" className="flex w-full items-center gap-2 px-4 py-3 hover:bg-cream"><ExternalLink className="size-4" /> Open in shop</a>
              <button onClick={remove} disabled={removing} className="flex w-full items-center gap-2 px-4 py-3 text-tomato-dark hover:bg-cream disabled:opacity-50"><Trash2 className="size-4" /> Remove</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="flex flex-1 flex-col px-1.5 pt-3 pb-1">
        <div className="flex items-start justify-between gap-3">
          <p className="font-bold leading-snug">{item.product.title}</p>
          <p className="font-display font-black tabular">{formatMoney(item.targetCents)}</p>
        </div>
        <p className={cn("text-sm", done ? "text-cream/70" : "text-mute")}>{item.merchant?.name ?? "Webshop"}</p>
        {hidden ? (
          <p className="mt-auto pt-4 text-sm font-semibold text-mute">🤫 It’s a surprise</p>
        ) : (
          <div className="mt-auto pt-4">
            <ChipProgress fundedCents={item.fundedCents} targetCents={item.targetCents} contributors={item.contributorCount} tone={done ? "dark" : "light"} />
            <p className="mt-2 flex justify-between text-sm tabular">
              <span>{item.contributorCount > 0 || item.fundedCents === 0 ? <><b className="font-display font-black">{formatMoney(item.fundedCents)}</b> raised</> : "Complete"}</span>
              <span className={done ? "text-butter" : "text-mute"}>{done ? (item.contributorCount > 0 ? `${item.contributorCount} people` : "") : `${formatMoney(remainingCents(item))} to go`}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
