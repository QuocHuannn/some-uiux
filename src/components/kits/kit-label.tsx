import type { KitLabel as Label } from "@/content/kits.generated";
import { cn } from "@/lib/utils";

const TEXT: Record<Label, string> = { verified: "Verified", beta: "Verified, beta", recheck: "Re-checking", draft: "Draft" };

/** Where a kit stands with its check. The page says in words what it means. */
export function KitLabel({ label, className }: { label: Label; className?: string }) {
  return (
    <span className={cn("inline-flex flex-none items-center gap-1 text-[14px] leading-5 font-semibold whitespace-nowrap", className)}>
      {(label === "verified" || label === "beta") && (
        <svg viewBox="0 0 20 20" aria-hidden="true" className="size-[18px]">
          <path fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" d="M10.0 0.6L12.5 2.3L15.5 2.4L16.6 5.2L18.9 7.1L18.1 10.0L18.9 12.9L16.6 14.8L15.5 17.6L12.5 17.7L10.0 19.4L7.5 17.7L4.5 17.6L3.4 14.8L1.1 12.9L1.9 10.0L1.1 7.1L3.4 5.2L4.5 2.4L7.5 2.3z" />
          <path fill="none" stroke="var(--site-ground, var(--background))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="m6.4 10.3 2.5 2.5 4.7-5.1" />
        </svg>
      )}
      {TEXT[label]}
    </span>
  );
}
