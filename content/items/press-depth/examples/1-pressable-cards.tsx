"use client";

import { useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { PressDepth } from "@/components/ui/some-uiux/press-depth/press-depth";

export const title = "Pressable cards";

const ROUTES = [
  { id: "river", name: "River loop", detail: "6 km · flat · two cafés" },
  { id: "ridge", name: "Ridge and back", detail: "11 km · one long climb" },
  { id: "woods", name: "Beech woods", detail: "8 km · muddy after rain" },
];

export default function PressDepthCardsExample() {
  const [picked, setPicked] = useState("river");
  // A radio group: one tab stop, arrow keys move and select.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = ROUTES.findIndex((r) => r.id === picked);
    const next = ROUTES[(i + step + ROUTES.length) % ROUTES.length]!;
    setPicked(next.id);
    e.currentTarget.querySelector<HTMLElement>(`[data-route="${next.id}"]`)?.focus();
  };
  return (
    <div role="radiogroup" aria-label="Saturday walk" onKeyDown={onKeyDown} className="mx-auto grid w-full max-w-[360px] gap-2.5">
      {ROUTES.map((r) => {
        const on = picked === r.id;
        return (
          <PressDepth key={r.id} radius={12} depth={3} tilt={3} block>
            <button
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              data-route={r.id}
              onClick={() => setPicked(r.id)}
              className={cn(
                "grid w-full gap-0.5 rounded-[12px] border bg-card px-4 py-3 text-start transition-colors duration-(--su-dur) ease-(--su-ease-out)",
                on ? "border-primary shadow-[inset_0_0_0_1px_var(--primary)]" : "border-border hover:border-[color-mix(in_srgb,var(--foreground)_24%,transparent)]",
                focusRing,
              )}
            >
              <span className="text-[14px] font-semibold">{r.name}</span>
              <span className="text-[12.5px] text-muted-foreground">{r.detail}</span>
            </button>
          </PressDepth>
        );
      })}
    </div>
  );
}
