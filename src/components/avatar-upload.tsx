"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

export function AvatarUpload({ name, current, error }: { name: string; current: string | null; error?: string }) {
  const [preview, setPreview] = useState<string | null>(current);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-5">
      <button type="button" onClick={() => input.current?.click()} className="group relative rounded-full" aria-label="Choose a profile picture">
        <Avatar name={name || "You"} src={preview} className="size-24 text-2xl ring-4 ring-white" />
        <span className="absolute right-0 bottom-0 grid size-9 place-items-center rounded-full bg-ink text-cream ring-4 ring-cream transition group-hover:scale-110">
          <Camera className="size-4" />
        </span>
      </button>
      <div className="text-sm">
        <button type="button" onClick={() => input.current?.click()} className="font-semibold underline">
          {preview ? "Change photo" : "Add a photo"}
        </button>
        <p className="mt-1 text-mute">So friends know it’s really you.</p>
        {error && <p className="mt-1 font-medium text-tomato-dark">{error}</p>}
      </div>
      <input
        ref={input}
        type="file"
        name="avatar"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setPreview(URL.createObjectURL(f));
        }}
      />
    </div>
  );
}
