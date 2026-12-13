"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { RichEditor, type RichCodeViews } from "@/components/ui/some-uiux/rich-editor/rich-editor";

export const title = "A chart from a fenced block";

const DOC = `Sign-ups by region this week, drawn from the block below. Switch to Code to edit it; the fence is saved as written.

\`\`\`bars
North: 412
South: 286
East: 133
West: 58
\`\`\`

Rows read \`Label: number\`. A row that does not shows what is wrong in place of the chart.`;

function Bars({ code }: { code: string }) {
  const rows = code
    .split("\n")
    .filter((l) => l.trim())
    .map((l, i) => {
      const m = /^\s*([^:]+):\s*(-?\d+(?:\.\d+)?)\s*$/.exec(l);
      if (!m) throw new Error(`Row ${i + 1} should read Label: number, not “${l.trim()}”.`);
      return { label: m[1].trim(), value: Number(m[2]) };
    });
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div role="img" aria-label={rows.map((r) => `${r.label} ${r.value}`).join(", ")} className="grid grid-cols-[minmax(4rem,7rem)_1fr_auto] items-center gap-x-4 gap-y-1.5 text-[13px]">
      {rows.map((r) => (
        <div key={r.label} className="contents">
          <span className="truncate text-muted-foreground">{r.label}</span>
          <span className="h-1.5 overflow-hidden rounded-full bg-foreground/[0.07]">
            <span className="block h-full rounded-full bg-foreground" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="text-right font-mono tabular-nums">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

const views: RichCodeViews = { bars: { tabs: ["Chart", "Code"], render: (code) => <Bars code={code} /> } };

export default function Example() {
  const [md, setMd] = useState(DOC);
  const [readOnly, setReadOnly] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-3">
      <RichEditor defaultValue={DOC} toolbar footer={false} minHeight="0" readOnly={readOnly} codeBlockViews={views} onChange={(v) => setMd(v as string)} />
      <Checkbox size="sm" label="Read only: the chart, no tabs" checked={readOnly} onChange={(e) => setReadOnly(e.target.checked)} />
      <pre tabIndex={0} aria-label="Markdown" className="whitespace-pre-wrap rounded-xl bg-muted/60 px-3.5 py-3 font-mono text-[12px] leading-relaxed text-muted-foreground">
        {md}
      </pre>
    </div>
  );
}
