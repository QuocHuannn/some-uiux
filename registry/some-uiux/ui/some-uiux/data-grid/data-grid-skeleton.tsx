/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-skeleton.tsx @95bb8b1.

import type { HTMLAttributes } from "react";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { cn } from "@/lib/some-uiux/utils";

/** Loading placeholder for a grid: an optional toolbar row of buttons above the grid area. */
export function DataGridSkeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div role="status" aria-label="Loading grid" data-slot="data-grid-skeleton" className={cn("flex w-full flex-col gap-3", className)} {...props} />;
}

export interface DataGridSkeletonToolbarProps extends HTMLAttributes<HTMLDivElement> {
  align?: "start" | "center" | "end";
  actionCount?: number;
}

export function DataGridSkeletonToolbar({ align = "end", actionCount = 4, className, ...props }: DataGridSkeletonToolbarProps) {
  return (
    <div
      data-slot="data-grid-skeleton-toolbar"
      className={cn("flex items-center gap-2", align === "start" && "justify-start", align === "center" && "justify-center", align === "end" && "justify-end", className)}
      {...props}
    >
      {Array.from({ length: actionCount }, (_, i) => (
        <Skeleton key={i} className="h-7 w-20 shrink-0 rounded-[8px]" />
      ))}
    </div>
  );
}

export interface DataGridSkeletonGridProps {
  /** Body rows drawn. Default 8. */
  rows?: number;
  /** Columns drawn. Default 5. */
  columns?: number;
  className?: string;
}

/** A grid-shaped placeholder: a header row and body rows of cell bars inside the grid frame. */
export function DataGridSkeletonGrid({ rows = 8, columns = 5, className }: DataGridSkeletonGridProps) {
  return (
    <div data-slot="data-grid-skeleton-grid" aria-hidden="true" className={cn("overflow-hidden rounded-[10px] border", className)}>
      {Array.from({ length: rows + 1 }, (_, r) => (
        <div key={r} className={cn("flex h-9 items-center gap-4 border-b px-3 last:border-b-0", r === 0 && "bg-muted/40")}>
          {Array.from({ length: columns }, (_, c) => (
            <Skeleton key={c} className={cn("h-3 rounded", c === 0 ? "w-6 flex-none" : "min-w-0 flex-1", r === 0 && "h-2.5")} />
          ))}
        </div>
      ))}
    </div>
  );
}
