"use client";

import { ArrowUpRight, Menu, TreeDeciduous } from "lucide-react";
import { NotchFrame, NotchItem } from "@/components/ui/some-uiux/notch-frame/notch-frame";

export const title = "Notch Frame";
export const flush = true;

const LINKS = ["Menu", "Evenings", "Find us"];
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default function NotchFrameExample() {
  return (
    <div className="bg-background p-3 sm:p-6">
      <NotchFrame
        radius={28}
        gap={10}
        fillet={18}
        border={false}
        shadow="lg"
        className="flex h-[540px] flex-col justify-end sm:h-[420px] lg:h-[600px]"
        backdrop={
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- must work outside Next.js */}
            <img src="/demo/rooms/courtyard-lit.webp" alt="" className="size-full object-cover" />
            <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent" />
          </>
        }
      >
        <NotchItem side="top" align="start" radius={18}>
          <a href="#olive-yard" className={`flex h-11 items-center gap-2 rounded-[14px] pr-3 pl-1 text-[17px] font-semibold tracking-tight text-foreground ${ring}`}>
            <TreeDeciduous aria-hidden="true" className="size-5 text-primary" />
            Olive Yard
          </a>
        </NotchItem>
        <NotchItem side="top" align="end" radius={18}>
          <nav aria-label="Olive Yard" className="flex h-11 items-center rounded-[14px]">
            {LINKS.map((l) => (
              <a key={l} href={`#${l.toLowerCase().replace(" ", "-")}`} className={`hidden h-9 items-center rounded-full px-3.5 text-[14px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:flex ${ring}`}>
                {l}
              </a>
            ))}
            <button type="button" aria-label="Open the menu" className={`grid size-11 place-items-center rounded-full text-foreground hover:bg-muted sm:hidden ${ring}`}>
              <Menu aria-hidden="true" className="size-5" />
            </button>
          </nav>
        </NotchItem>
        <NotchItem side="end" position={0.46} className="max-sm:hidden">
          <span className="flex w-9 items-center gap-2 rounded-full py-4 text-[12px] font-medium text-muted-foreground [writing-mode:vertical-rl]">
            <span aria-hidden="true" className="ms-1.5 size-2 rounded-full bg-emerald-500" />
            Open until 23:00
          </span>
        </NotchItem>
        <NotchItem side="bottom" align="end">
          <a href="#book" className={`flex h-14 items-center gap-3 rounded-full bg-primary pr-2 pl-6 text-[15px] font-medium text-primary-foreground ${ring}`}>
            Book a table
            <span className="grid size-10 place-items-center rounded-full bg-primary-foreground text-primary">
              <ArrowUpRight aria-hidden="true" className="size-5" />
            </span>
          </a>
        </NotchItem>
        <div className="max-w-md p-6 pb-24 text-white sm:p-10 sm:pb-10">
          <h3 className="text-[34px] leading-[1.05] font-semibold tracking-tight text-balance sm:text-[46px]">Supper under the olive tree</h3>
          <p className="mt-3 text-[15px] leading-relaxed text-white/85">Eleven tables, one long menu and a courtyard that stays warm until the last glass.</p>
        </div>
      </NotchFrame>
    </div>
  );
}
