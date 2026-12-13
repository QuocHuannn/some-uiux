"use client";

import { GlassSurface } from "@/components/ui/some-uiux/glass-surface/glass-surface";
import { Button } from "@/components/ui/some-uiux/button";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Floating bars over a feed";
export const flush = true;

const POSTS = [
  { who: "Research agent", when: "09:12", text: "Pulled 14 sources on harbour logistics and kept the 6 with primary data.", img: { src: "/demo/workspace/harbour-morning.webp", alt: "Boats moored along a harbour wall at sunrise" } },
  { who: "Mara Lind", when: "09:20", text: "Can you drop the two blog posts and add the port authority's yearly report instead?" },
  { who: "Research agent", when: "09:21", text: "Done. Swapped 2 sources, re-ran the summary: 1,180 tokens in, 412 out, $0.006." },
  { who: "Research agent", when: "09:34", text: "Market visit notes are attached. Prices are in local currency, converted at the run date.", img: { src: "/demo/workspace/market-stalls.webp", alt: "Market stalls under awnings" } },
  { who: "Theo Park", when: "09:41", text: "Looks right. Ship the brief to the ops channel when the last check passes." },
  { who: "Research agent", when: "09:42", text: "Last check passed. Sent to #ops with the source list." },
];

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d={d} />
  </svg>
);

export default function FloatingBarsExample() {
  return (
    <div className="px-4 py-8 sm:px-8 sm:py-10">
      <div
        tabIndex={0}
        role="region"
        aria-label="Run thread"
        className={cn("relative mx-auto h-[26rem] max-w-xl overflow-y-auto overscroll-contain rounded-2xl border bg-background", focusRing)}
      >
        <GlassSurface as="header" material="thick" elevation="sm" className="sticky top-2 z-10 mx-2 flex items-center justify-between gap-3 rounded-xl px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold">Harbour logistics brief</p>
            <p className="truncate text-[12px] text-muted-foreground">Research agent · 6 messages</p>
          </div>
          <Button variant="ghost" size="sm" aria-label="Run settings" icon={<Icon d="M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />} />
        </GlassSurface>

        <ol className="grid gap-4 px-4 pt-4 pb-24">
          {POSTS.map((p, i) => (
            <li key={i} className="grid gap-1.5">
              <div className="flex items-baseline gap-2">
                <span className="text-[13px] font-medium">{p.who}</span>
                <time className="text-[12px] text-muted-foreground tabular-nums">{p.when}</time>
              </div>
              <p className="text-[13.5px] leading-relaxed text-pretty">{p.text}</p>
              {p.img && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.img.src} alt={p.img.alt} className="mt-1 aspect-[16/9] w-full rounded-xl object-cover" />
              )}
            </li>
          ))}
        </ol>

        <GlassSurface material="regular" elevation="lg" className="sticky bottom-3 z-10 mx-3 flex items-center gap-2 rounded-xl p-2">
          <label htmlFor="glass-reply" className="sr-only">
            Reply to the agent
          </label>
          <input
            id="glass-reply"
            placeholder="Reply to the agent…"
            className={cn("h-8 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-[13.5px] placeholder:text-muted-foreground", focusRing)}
          />
          <Button size="sm" aria-label="Send reply" icon={<Icon d="M2.5 8h10M9 4.5 12.5 8 9 11.5" />} />
        </GlassSurface>
      </div>
    </div>
  );
}
