"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { RevisionHistory, type Revision } from "@/components/ui/some-uiux/blocks/content/revision-history";
import { NOW, REVISIONS } from "../demo";

export const title = "Your own diff and body";

const paragraphs = (text: string) => text.split(/\n{2,}/).filter(Boolean);
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** A paragraph diff, the kind a server might send: changed paragraphs as a removed and an added block, the rest as is. */
function ParagraphDiff({ base, target }: { base: Revision; target: Revision }) {
  const a = paragraphs(base.text);
  const b = paragraphs(target.text);
  return (
    <div className="flex flex-col gap-3 text-[14.5px] leading-7">
      {b.map((p, i) =>
        a[i] === p ? (
          <p key={i} className="text-muted-foreground">
            {p}
          </p>
        ) : (
          <div key={i} className="rounded-lg bg-muted/50 px-3 py-2">
            {a[i] && <del className="block text-red-700 decoration-red-500/60 dark:text-red-300">{a[i]}</del>}
            <ins className="mt-1 block text-emerald-800 no-underline dark:text-emerald-300">{p}</ins>
          </div>
        ),
      )}
    </div>
  );
}

export default function Example() {
  const [open, setOpen] = useState("newest");
  return (
    <>
      <RevisionHistory
        key={open}
        className="h-[34rem]"
        revisions={REVISIONS}
        now={NOW}
        currentId="r5"
        defaultSelectedId={open === "newest" ? "r6" : "r1"}
        renderDiff={(base, target) => <ParagraphDiff base={base} target={target} />}
        diffStats={(base, target) => {
          const a = paragraphs(base.text);
          const b = paragraphs(target.text);
          let added = 0;
          let removed = 0;
          b.forEach((p, i) => {
            if (a[i] === p) return;
            added += words(p);
            removed += a[i] ? words(a[i]) : 0;
          });
          return { added, removed };
        }}
        renderBody={(r) => (
          <div className="flex flex-col gap-3 text-[14.5px] leading-7 text-foreground/90">
            {paragraphs(r.text).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        )}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Open">
            <SegmentedControl
              size="sm"
              aria-label="Open"
              value={open}
              onValueChange={setOpen}
              options={[
                { value: "newest", label: "Newest" },
                { value: "first", label: "First" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
