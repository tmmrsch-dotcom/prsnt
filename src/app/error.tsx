"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-5 text-center">
      <p className="text-5xl">🎈</p>
      <h1 className="mt-6 font-display text-3xl font-black">Something slipped.</h1>
      <p className="mt-3 max-w-sm text-mute">That didn’t work as planned. Give it another go.</p>
      <Button size="lg" className="mt-8" onClick={reset}>Try again</Button>
    </div>
  );
}
