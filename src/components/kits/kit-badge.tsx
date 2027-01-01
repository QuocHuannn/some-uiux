"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KitLabel as Label } from "@/content/kits.generated";
import { KitLabel } from "./kit-label";

/** A kit's label on its tile, with what it means under it: for a mouse over it, the keyboard on it, or a tap. */
export function KitBadge({ label, name, says }: { label: Label; name: string; says: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const press = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", press);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", press);
    };
  }, [open]);
  return (
    <span ref={box} className="kit-badge" onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)} onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}>
      <button type="button" aria-describedby={id} onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOpen(true)} onBlur={() => setOpen(false)} onClick={() => setOpen(true)}>
        <KitLabel label={label} />
        <span className="sr-only">, {name}</span>
      </button>
      <span id={id} role="tooltip" className="kit-tip" hidden={!open}>
        {says}
      </span>
    </span>
  );
}
