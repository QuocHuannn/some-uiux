"use client";

import { Pause } from "lucide-react";
import { MediaDock } from "@/components/ui/some-uiux/media-dock";

export const title = "Draggable media dock";

export default function DraggableMediaDockExample() {
  return (
    <div className="relative h-80 w-full overflow-hidden rounded-xl border bg-muted/30 [background-image:radial-gradient(color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1px)] [background-size:16px_16px]">
      <MediaDock position="absolute" title="Now playing">
        <div className="flex items-center gap-3 px-3 pb-3 pr-[11px]">
          <div
            aria-hidden
            className="size-12 shrink-0 rounded-lg bg-[#0b0b10] bg-[radial-gradient(60%_70%_at_20%_25%,#ff7a59_0%,transparent_70%),radial-gradient(55%_65%_at_85%_20%,#7c4dff_0%,transparent_70%),radial-gradient(70%_50%_at_45%_100%,#0f766e_0%,transparent_75%)]"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium">Morning focus</p>
            <p className="truncate text-[12px] text-muted-foreground">Ambient mix, 42 min</p>
          </div>
          <button type="button" aria-label="Pause" className="grid size-[34px] shrink-0 place-items-center rounded-full border hover:bg-accent">
            <Pause className="size-3.5 fill-current" aria-hidden />
          </button>
        </div>
      </MediaDock>
    </div>
  );
}
