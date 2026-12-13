"use client";

import { useState } from "react";
import { RichEditor, type RichChipItem } from "@/components/ui/some-uiux/rich-editor/rich-editor";

export const title = "Your own ref format";

const ITEMS: RichChipItem[] = [
  { id: "WEB-1", label: "Checkout fails on Safari", kind: "issue" },
  { id: "WEB-4", label: "Slow search on the docs", kind: "issue" },
  { id: "weekend-rota", label: "Weekend rota", kind: "doc" },
];
const cache = new Map(ITEMS.map((i) => [`${i.kind}/${i.id}`, i]));
const DOC = "Release is blocked by @issue/WEB-1 and @issue/NOPE-9. The plan is in @doc/weekend-rota.";

export default function Example() {
  const [md, setMd] = useState(DOC);
  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-3">
      <RichEditor
        defaultValue={DOC}
        toolbar={false}
        footer={false}
        dragHandle={false}
        minHeight="0"
        className="[&_.ProseMirror]:px-5! [&_.ProseMirror]:py-4!"
        onChange={(v) => setMd(v as string)}
        refs={{
          search: (q) => ITEMS.filter((i) => `${i.id} ${i.label}`.toLowerCase().includes(q.toLowerCase())),
          serialize: (ref) => `@${ref.kind}/${ref.id}`,
          parse: { pattern: /@(issue|doc)\/([A-Za-z0-9-]+)/, toItem: (m) => cache.get(`${m[1]}/${m[2]}`) ?? null },
        }}
      />
      <pre tabIndex={0} aria-label="Markdown" className="whitespace-pre-wrap rounded-xl bg-muted/60 px-3.5 py-3 font-mono text-[12px] leading-relaxed text-muted-foreground">
        {md}
      </pre>
      <p className="px-0.5 text-[12.5px] text-muted-foreground">Type [[ to link an issue. NOPE-9 is not in the lookup, so it stays unresolved and keeps its text.</p>
    </div>
  );
}
