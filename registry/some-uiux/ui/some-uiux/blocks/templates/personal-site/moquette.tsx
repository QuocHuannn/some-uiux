"use client";
/** @registry part-of="template-personal-site" */
/** The cloth bus seats are covered in: small shapes, loud colours, made to hide everything that happens on a bus. */
import { useId } from "react";
import { cn } from "@/lib/some-uiux/utils";

export function Moquette({ className, size = 48 }: { className?: string; /** Width of one repeat, in px. */ size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg aria-hidden="true" className={cn("block size-full", className)}>
      <defs>
        <pattern id={id} width={size} height={size} viewBox="0 0 48 48" patternUnits="userSpaceOnUse">
          <rect width="48" height="48" fill="var(--cloth)" />
          <path d="M0 0h12v12H0zM24 24h12v12H24z" fill="var(--cloth-a)" />
          <path d="M12 12h12v12H12zM36 36h12v12H36z" fill="var(--cloth-b)" />
          <path d="M24 0h12v6H24zM0 24h12v6H0zM36 12h6v12h-6zM12 36h6v12h-6z" fill="var(--cloth-c)" />
          <path d="M3 3h6v6H3zM27 27h6v6h-6zM30 6h6v6h-6zM6 30h6v6H6z" fill="var(--cloth-b)" />
          <path d="M15 15h6v6h-6zM39 39h6v6h-6zM42 18h6v6h-6zM18 42h6v6h-6z" fill="var(--cloth-a)" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
