"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { cn } from "@/lib/cn";

export function ShareBar({ url, title, className }: { url: string; title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const text = `${title} 🎁 Chip in for something I’d love on PRSNT: ${url}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const el = document.createElement("textarea");
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text: `${title} 🎁`, url });
      } catch {
        /* user cancelled */
      }
    } else copy();
  };
  return (
    <div className={cn("flex flex-col gap-2 sm:flex-row", className)}>
      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-chip bg-cream py-1.5 pr-1.5 pl-5">
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{url.replace(/^https?:\/\//, "")}</span>
        <button onClick={copy} className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-chip px-4 text-sm font-bold transition", copied ? "bg-cobalt text-white" : "bg-ink text-cream hover:bg-black")}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      <div className="flex gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-chip bg-[#25D366] px-5 text-sm font-bold text-white transition hover:brightness-95 sm:flex-none"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.7.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zM12 0a12 12 0 0 0-10.3 18L0 24l6.2-1.6A12 12 0 1 0 12 0z" /></svg>
          WhatsApp
        </a>
        <button onClick={nativeShare} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-chip border-2 border-ink/10 bg-white px-5 text-sm font-bold transition hover:border-ink sm:flex-none">
          <Share2 className="size-4" /> Share
        </button>
      </div>
    </div>
  );
}
