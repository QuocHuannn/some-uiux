"use client";

import { AsciiImage } from "@/components/ui/some-uiux/ascii-image/ascii-image";

export const title = "Styled with classes";
export const flush = true;

const ITEMS = [
  { title: "Phosphor", note: "bg-zinc-950 text-emerald-400, blocks", className: "bg-zinc-950 text-emerald-400", charset: "blocks", color: "ink" as const },
  { title: "Paper", note: "bg-amber-50 text-stone-800, braille", className: "bg-amber-50 text-stone-800", charset: "braille", color: "ink" as const },
  { title: "Photo colours", note: "bg-black, ascii", className: "bg-black text-white", charset: "ascii", color: "source" as const },
];

export default function AsciiImageStyles() {
  return (
    <div className="mx-auto grid w-full max-w-[860px] gap-4 px-4 py-8 sm:grid-cols-3">
      {ITEMS.map((it) => (
        <figure key={it.title} className="overflow-hidden rounded-xl border border-border bg-card">
          <AsciiImage
            src="/demo/marketing/template-studio-landing/fox.webp"
            alt="A glazed ceramic fox sitting on a teal shelf"
            charset={it.charset}
            color={it.color}
            size={8}
            className={`aspect-square w-full ${it.className}`}
          />
          <figcaption className="border-t border-border px-3.5 py-2.5">
            <p className="text-[13.5px] font-semibold text-foreground">{it.title}</p>
            <p className="font-mono text-[11.5px] text-muted-foreground">{it.note}</p>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
