"use client";

import { useEffect, useRef, useState } from "react";
import { Gift } from "lucide-react";
import { cn } from "@/lib/cn";

/** Product photo with a branded fallback when there's no image or it fails to load. */
export function ProductImage({ src, alt, className, imgClassName }: { src: string | null | undefined; alt: string; className?: string; imgClassName?: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    setFailed(false);
    // The image may have failed before hydration attached onError.
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [src]);
  return (
    <div className={cn("relative overflow-hidden bg-oat", className)}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={ref} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={cn("absolute inset-0 size-full object-cover text-transparent", imgClassName)} />
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_30%_20%,#FFD75E_0,transparent_45%),radial-gradient(circle_at_80%_90%,#CDBEF7_0,transparent_50%)]">
          <Gift className="size-[30%] max-h-10 max-w-10 text-ink/30" strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}
