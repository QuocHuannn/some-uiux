"use client";

import { cn } from "@/lib/utils";
import "./choices.css";

/** One of a few, as buttons side by side: the chosen one is filled. `label` names the group. */
export function Choices<T extends string>({ label, choices, value, onChange, className }: { label: string; choices: { value: T; label: string; count?: number; disabled?: boolean }[]; value: T; onChange: (value: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("site-choices", className)}>
      {choices.map((c) => (
        <button key={c.value} type="button" aria-pressed={c.value === value} disabled={c.disabled} onClick={() => c.value !== value && onChange(c.value)}>
          {c.label}
          {c.count !== undefined && <span>{c.count}</span>}
        </button>
      ))}
    </div>
  );
}
