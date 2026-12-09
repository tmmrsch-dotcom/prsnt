"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { ChipProgress } from "@/components/ui/chip-progress";
import { ProductImage } from "@/components/product-image";
import { IMG } from "@/lib/images";
import { formatMoney } from "@/lib/money";

const START_SEGMENTS = [10000, 5000, 2500, 15000, 5000, 5000];
const START = { funded: 42500, people: 6, segments: START_SEGMENTS };
const TARGET = 80000;
const NAMES = ["Sophie", "Daan", "Oma", "Jasper", "Lotte", "Mila", "Bram", "Fleur", "Thijs", "Noor"];

/** Playful, local-only demo of chipping in. Nothing is saved. */
export function GiveTogether() {
  const [state, setState] = useState(START);
  const [last, setLast] = useState<{ name: string; amount: number; key: number } | null>(null);
  const done = state.funded >= TARGET;

  const give = (cents: number) => {
    if (done) return;
    const amount = Math.min(cents, TARGET - state.funded);
    setState((s) => ({ funded: s.funded + amount, people: s.people + 1, segments: [...s.segments, amount] }));
    setLast({ name: NAMES[state.people % NAMES.length], amount, key: state.people });
  };

  return (
    <div className="relative rounded-[32px] bg-white p-5 shadow-lift sm:p-7">
      <div className="flex gap-5">
        <ProductImage src={IMG.chair} alt="Designer lounge chair" className="size-28 shrink-0 rounded-3xl sm:size-36" />
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <p className="text-xs font-bold tracking-widest text-mute uppercase">For Emma · fonQ</p>
            <p className="mt-1 font-display text-xl leading-tight font-bold sm:text-2xl">Lounge Chair & Ottoman</p>
          </div>
          <p className="font-display text-3xl font-black tabular">{formatMoney(TARGET)}</p>
        </div>
      </div>

      <ChipProgress fundedCents={state.funded} targetCents={TARGET} contributors={state.people} segments={state.segments} size="lg" className="mt-6" />
      <div className="mt-3 flex items-baseline justify-between text-sm font-semibold tabular">
        <span>
          <motion.span key={state.funded} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="text-lg font-bold">
            {formatMoney(state.funded)}
          </motion.span>{" "}
          raised
        </span>
        <span className="text-mute">{done ? "Fully funded" : `${formatMoney(TARGET - state.funded)} remaining`}</span>
      </div>

      <div className="mt-6 grid grid-cols-4 gap-2">
        {[500, 1000, 2500, 5000].map((c) => (
          <button
            key={c}
            onClick={() => give(c)}
            disabled={done}
            className="h-12 rounded-2xl border-2 border-ink/10 font-bold transition hover:border-ink hover:bg-butter active:scale-95 disabled:opacity-40"
          >
            {formatMoney(c)}
          </button>
        ))}
      </div>

      <div className="mt-4 h-6 text-center text-sm">
        <AnimatePresence mode="wait">
          {done ? (
            <motion.p key="done" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center gap-3 font-bold text-tomato">
              🎉 Wish fulfilled! {state.people} people made it happen.
              <button onClick={() => { setState(START); setLast(null); }} className="inline-flex items-center gap-1 text-xs font-semibold text-mute underline">
                <RotateCcw className="size-3" /> again
              </button>
            </motion.p>
          ) : last ? (
            <motion.p key={last.key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-mute">
              <b className="text-ink">{last.name}</b> chipped in {formatMoney(last.amount)}
            </motion.p>
          ) : (
            <motion.p key="hint" className="text-mute">Tap an amount and watch the wish come closer.</motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
