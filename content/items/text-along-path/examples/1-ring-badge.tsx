"use client";

import { cn, focusRing } from "@/lib/some-uiux/utils";
import { TextAlongPath } from "@/components/ui/some-uiux/text-along-path/text-along-path";

export const title = "Ring badge";

export default function TextAlongPathBadgeExample() {
  return (
    <div className="flex items-center justify-center px-5 py-12">
      <a
        href="#open-studio"
        className={cn(focusRing, "group relative grid size-44 place-items-center rounded-full focus-visible:outline-offset-4")}
      >
        <TextAlongPath
          text="Open studio Saturdays"
          separator="  ✳  "
          shape="ring"
          speed={22}
          fontSize={24}
          label="Open studio Saturdays"
          textClassName="font-medium tracking-[0.14em] uppercase"
          className="absolute inset-0 size-full text-foreground"
        />
        <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground transition-transform duration-200 group-hover:scale-105">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5">
            <path d="M4 12 12 4M6 4h6v6" />
          </svg>
        </span>
      </a>
    </div>
  );
}
