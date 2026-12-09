"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { ChipProgress } from "@/components/ui/chip-progress";
import { ProductImage } from "@/components/product-image";
import { Avatar } from "@/components/ui/avatar";
import { IMG } from "@/lib/images";
import { formatMoney } from "@/lib/money";

const ITEMS = [
  { title: "Lounge Chair & Ottoman", shop: "fonQ", img: IMG.chair, funded: 42500, target: 80000, people: 6 },
  { title: "Sony WH-1000XM5", shop: "Coolblue", img: IMG.headphones, funded: 21000, target: 34900, people: 4 },
  { title: "Instant Film Camera", shop: "bol", img: IMG.camera, funded: 14900, target: 14900, people: 4 },
];

const ease = [0.22, 1, 0.36, 1] as const;

export function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      {/* Decorative chips */}
      <motion.span
        className="absolute -top-6 -left-6 size-16 rounded-full bg-butter"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.6, type: "spring", stiffness: 200 }}
      />
      <motion.span
        className="absolute -right-4 bottom-24 size-10 rounded-full bg-cobalt"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.8, type: "spring", stiffness: 200 }}
      />

      <motion.div
        className="relative overflow-hidden rounded-[32px] bg-white shadow-lift"
        initial={{ opacity: 0, y: 30, rotate: -1 }}
        animate={{ opacity: 1, y: 0, rotate: -1.5 }}
        transition={{ duration: 0.9, ease }}
      >
        <div className="relative h-28 overflow-hidden">
          <ProductImage src={IMG.coverBirthday} alt="" className="absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent" />
          <div className="absolute bottom-3 left-5 flex items-center gap-3 text-cream">
            <Avatar name="Emma de Vries" src={IMG.avatarEmma} className="size-10 ring-2 ring-cream" />
            <div>
              <p className="font-display text-lg leading-none font-bold">Emma turns 30</p>
              <p className="mt-1 text-xs text-cream/80">Birthday · in 24 days</p>
            </div>
          </div>
        </div>
        <ul className="divide-y divide-ink/5">
          {ITEMS.map((item, i) => {
            const done = item.funded >= item.target;
            return (
              <motion.li
                key={item.title}
                className="flex items-center gap-4 px-5 py-4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.35 + i * 0.12, duration: 0.6, ease }}
              >
                <ProductImage src={item.img} alt={item.title} className="size-16 shrink-0 rounded-2xl" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-[15px] font-bold">{item.title}</p>
                    <p className="text-sm font-bold tabular">{formatMoney(item.target)}</p>
                  </div>
                  <p className="text-xs text-mute">{item.shop}</p>
                  <ChipProgress fundedCents={item.funded} targetCents={item.target} contributors={item.people} size="sm" className="mt-2" />
                  <p className="mt-1.5 text-xs font-semibold tabular">
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-tomato">
                        <Check className="size-3.5" strokeWidth={3} /> Wish come true!
                      </span>
                    ) : (
                      <>
                        {formatMoney(item.funded)} raised <span className="text-mute">· {formatMoney(item.target - item.funded)} to go</span>
                      </>
                    )}
                  </p>
                </div>
              </motion.li>
            );
          })}
        </ul>
      </motion.div>

      {/* Floating moments */}
      <motion.div
        className="absolute -bottom-12 -left-4 flex items-center gap-3 rounded-chip bg-ink py-2 pr-5 pl-2 text-cream shadow-lift sm:-left-12"
        initial={{ opacity: 0, y: 20, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 1.2, duration: 0.6, ease }}
      >
        <span className="grid size-9 place-items-center rounded-full bg-butter font-bold text-ink">A</span>
        <span className="text-sm">
          <b>Anna</b> chipped in <b className="text-butter">€25</b>
        </span>
      </motion.div>
      <motion.div
        className="absolute -top-4 -right-2 rotate-3 rounded-2xl bg-lavender px-4 py-3 text-sm font-semibold text-burgundy shadow-soft sm:-right-10"
        initial={{ opacity: 0, y: -10, rotate: 8 }}
        animate={{ opacity: 1, y: 0, rotate: 3 }}
        transition={{ delay: 1.5, duration: 0.6, ease }}
      >
        “Voor jou, lieverd!” <span className="font-normal">· Oma Riet</span>
      </motion.div>
    </div>
  );
}
