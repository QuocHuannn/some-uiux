import type { KitLabel as Label } from "@/content/kits.generated";
import { cn } from "@/lib/utils";

const LOOK: Record<Label, { text: string; className: string }> = {
  verified: { text: "Verified", className: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" },
  beta: { text: "Verified · Beta", className: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" },
  recheck: { text: "Re-checking", className: "bg-amber-500/15 text-amber-800 dark:text-amber-300" },
  draft: { text: "Draft", className: "bg-muted text-muted-foreground" },
};

/** Where a kit stands with its check. The page says in words what it means. */
export function KitLabel({ label, className }: { label: Label; className?: string }) {
  return <span className={cn("flex-none rounded-full px-2 text-[11.5px] leading-5 font-semibold whitespace-nowrap", LOOK[label].className, className)}>{LOOK[label].text}</span>;
}
