"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { LineNav, type LineNavItem } from "@/components/ui/some-uiux/line-nav/line-nav";

export const title = "Follows the article";

const PARTS: (LineNavItem & { text: string[] })[] = [
  {
    id: "ln-sourdough-starter",
    label: "Feed the starter",
    href: "#ln-sourdough-starter",
    text: ["Feed it the night before: equal weights of flour and water, stirred into a spoonful of the old starter.", "By morning it should have doubled and smell like yoghurt. If it has not, give it two more hours somewhere warm."],
  },
  {
    id: "ln-sourdough-mix",
    label: "Mix the dough",
    href: "#ln-sourdough-mix",
    text: ["Stir 350 g of water into 500 g of flour until no dry patches are left, then rest it for forty minutes.", "Add 100 g of starter and 10 g of salt and squeeze them through with wet hands until the dough feels smooth again."],
  },
  {
    id: "ln-sourdough-folds",
    label: "Stretch and fold",
    href: "#ln-sourdough-folds",
    text: ["Every half hour, lift one side of the dough and fold it over the rest. Turn the bowl and repeat four times.", "Four rounds are enough. The dough should hold its shape a little longer after each one."],
  },
  {
    id: "ln-sourdough-shape",
    label: "Shape the loaf",
    href: "#ln-sourdough-shape",
    text: ["Tip it onto a bare counter, pull the edges into the middle and roll it over so the seam sits underneath.", "Drag it towards you a few times to tighten the skin, then drop it seam up into a floured basket."],
  },
  {
    id: "ln-sourdough-proof",
    label: "Cold proof",
    href: "#ln-sourdough-proof",
    text: ["Cover the basket and leave it in the fridge overnight, twelve to sixteen hours.", "Cold dough is easier to score and holds a sharper ear in the oven."],
  },
  {
    id: "ln-sourdough-bake",
    label: "Bake",
    href: "#ln-sourdough-bake",
    text: ["Heat a lidded pot at 250 °C for forty-five minutes. Turn the loaf out, score it and lower it in.", "Twenty minutes with the lid on, then twenty to twenty-five with it off, until the crust is deep brown.", "Let it cool for an hour before cutting. The crumb is still setting."],
  },
];

export default function FollowsTheArticleExample() {
  const article = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(PARTS[0].id);
  // While a click glides the article, the observer must not pull the mark back to the sections it passes.
  const gliding = useRef(0);

  useEffect(() => {
    const root = article.current;
    if (!root) return;
    let frame = 0;
    // The current step is the last one whose heading has passed the top third of the box; at the very end, the last.
    const measure = () => {
      frame = 0;
      if (gliding.current) return;
      const line = root.scrollTop + root.clientHeight * 0.3;
      let id = PARTS[0].id;
      for (const part of PARTS) {
        const el = document.getElementById(part.id);
        if (el && el.offsetTop <= line) id = part.id;
      }
      if (root.scrollTop + root.clientHeight >= root.scrollHeight - 2) id = PARTS[PARTS.length - 1].id;
      setValue(id);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const end = () => {
      clearTimeout(gliding.current);
      gliding.current = 0;
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("scrollend", end);
    return () => {
      root.removeEventListener("scroll", onScroll);
      root.removeEventListener("scrollend", end);
      cancelAnimationFrame(frame);
      clearTimeout(gliding.current);
    };
  }, []);

  const go = (item: LineNavItem, event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    const root = article.current;
    const el = document.getElementById(item.id);
    if (!root || !el) return;
    event.preventDefault();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    clearTimeout(gliding.current);
    // Released by scrollend, or by this timeout where scrollend is missing or nothing had to move.
    gliding.current = window.setTimeout(() => (gliding.current = 0), reduced ? 50 : 1400);
    // The scroll box is positioned, so a section's offsetTop is measured from the box's own top.
    root.scrollTo({ top: el.offsetTop - 8, behavior: reduced ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
  };

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <div className="grid overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-[190px_minmax(0,1fr)]">
        <div className="border-b border-border px-4 sm:border-e sm:border-b-0">
          <LineNav label="Recipe steps" current="location" items={PARTS} value={value} onValueChange={setValue} onItemClick={go} className="max-h-[180px] overflow-y-auto sm:max-h-none" />
        </div>
        <div ref={article} role="region" aria-label="Weekend sourdough" tabIndex={0} className="relative h-[360px] overflow-y-auto px-5 py-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
          <h3 className="text-[17px] font-semibold tracking-tight">Weekend sourdough</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">One loaf, started on Friday evening, out of the oven by Saturday lunch.</p>
          {PARTS.map((part, i) => (
            <section key={part.id} id={part.id} tabIndex={-1} className="mt-6 scroll-mt-2 outline-none last:pb-[200px]">
              <h4 className="text-[14px] font-semibold">
                <span className="me-2 text-muted-foreground tabular-nums">{i + 1}</span>
                {part.label}
              </h4>
              {part.text.map((t) => (
                <p key={t} className="mt-2 text-[13.5px] leading-[22px] text-muted-foreground">
                  {t}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
