"use client";

import { useEffect, useRef, useState } from "react";
import { FOCUS } from "@/components/docs/gallery-controls";
import { hit } from "@/lib/hits";
import { kitItem } from "@/lib/kit-paths";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { cn } from "@/lib/utils";

/** Shares the page as it is now, choices included: the phone's own sheet on a touch screen, else a copied link. */
export function KitShare({ id, name }: { id: string; name: string }) {
  const [said, setSaid] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const share = async () => {
    const url = window.location.href;
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      // Rejects when the sheet is closed without a choice.
      await navigator.share({ title: `${name}, a some-uiux style kit`, url }).then(
        () => hit({ type: "kit_share", key: kitItem(id) }),
        () => {},
      );
      return;
    }
    const done = await writeClipboard(url).then(
      () => {
        hit({ type: "kit_share", key: kitItem(id) });
        return "Link copied";
      },
      () => "Could not copy",
    );
    setSaid(done);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid(""), 2000);
  };
  return (
    <button type="button" onClick={() => void share()} className={cn("inline-flex h-8 min-w-24 flex-none cursor-pointer items-center justify-center rounded-lg border bg-background px-3 text-[13px] font-medium hover:bg-muted pointer-coarse:h-11", FOCUS)}>
      {/* The name stays "Share" while the answer shows. */}
      <span aria-hidden={said ? true : undefined}>{said || "Share"}</span>
      {said && <span className="sr-only">Share</span>}
      <span role="status" className="sr-only">
        {said}
      </span>
    </button>
  );
}
