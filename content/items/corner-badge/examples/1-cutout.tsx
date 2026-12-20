"use client";

import { CalendarClock } from "lucide-react";
import { CornerBadge } from "@/components/ui/some-uiux/corner-badge/corner-badge";

export const title = "Cutout";

export default function CornerCutoutExample() {
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <div className="grid w-full max-w-xl gap-4 rounded-2xl bg-muted/70 p-4 sm:grid-cols-2 sm:p-6 dark:bg-muted/30">
        <article aria-labelledby="cb-person" className="relative grid gap-1 rounded-2xl bg-card p-5 pr-20 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_8px_24px_-12px_rgb(0_0_0/0.25)] ring-1 ring-border/60">
          <CornerBadge variant="cutout" size={52} gap={5}>
            <span aria-hidden="true" className="grid size-full place-items-center bg-[linear-gradient(135deg,var(--primary),color-mix(in_oklab,var(--primary)_55%,var(--background)))] text-[15px] font-semibold text-primary-foreground">
              NA
            </span>
          </CornerBadge>
          <h3 id="cb-person" className="text-[14px] font-medium">
            Noor Aziz
          </h3>
          <p className="text-[13px] text-muted-foreground">Reviewing your pull request · 4 comments</p>
          <p className="mt-2 text-[12px] text-muted-foreground">Last active 6 min ago</p>
        </article>
        <article aria-labelledby="cb-sync" className="relative grid gap-1 rounded-2xl bg-card p-5 pr-20 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_8px_24px_-12px_rgb(0_0_0/0.25)] ring-1 ring-border/60">
          <CornerBadge variant="cutout" shape="rounded" size={48} gap={5} radius={12}>
            <CalendarClock aria-hidden="true" className="size-5 text-muted-foreground" />
          </CornerBadge>
          <h3 id="cb-sync" className="text-[14px] font-medium">
            Calendar sync
          </h3>
          <p className="text-[13px] text-muted-foreground">Busy times from three calendars block new bookings.</p>
          <p className="mt-2 text-[12px] text-muted-foreground">Synced 2 min ago</p>
        </article>
      </div>
    </div>
  );
}
