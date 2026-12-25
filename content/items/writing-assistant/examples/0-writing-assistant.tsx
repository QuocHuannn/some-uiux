"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { WritingAssistant } from "@/components/ui/some-uiux/writing-assistant/writing-assistant";
import { sampleRespond } from "@/components/ui/some-uiux/writing-assistant/writing-assistant-utils";

export const title = "Writing Assistant";
export const flush = true;

const DRAFT = `Release notes: Northwind 4.2

Thanks for your patience while we finished the order timeline. We would like to inform you that the launch has been moved to next Thursday because the design review took a lot longer than we planned.

Everything else in the changelog is unchanged. Reply here if anything looks off and we will pick it up the same day.`;
const SENTENCE = "We would like to inform you that the launch has been moved to next Thursday because the design review took a lot longer than we planned.";

export default function Example() {
  const area = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(DRAFT);
  const start0 = DRAFT.indexOf(SENTENCE);
  const [range, setRange] = useState<[number, number]>([start0, start0 + SENTENCE.length]);
  const selection = text.slice(range[0], range[1]);

  const replace = (value: string) => {
    const next = text.slice(0, range[0]) + value + text.slice(range[1]);
    setText(next);
    setRange([range[0], range[0] + value.length]);
  };
  const track = () => {
    const el = area.current;
    if (el) setRange([el.selectionStart, el.selectionEnd]);
  };
  const selectSentence = () => {
    const el = area.current;
    if (!el) return;
    const s = text.indexOf(SENTENCE);
    const from = s >= 0 ? s : 0;
    el.focus();
    el.setSelectionRange(from, s >= 0 ? from + SENTENCE.length : text.length);
    track();
  };

  return (
    <div className="@container">
      <div className="grid gap-4 py-2 @3xl:grid-cols-[1fr_340px] @3xl:gap-0 @3xl:py-0">
        <div className="flex min-w-0 flex-col gap-2 @3xl:p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">Release notes · Draft</span>
            <Button variant="ghost" size="xs" onClick={selectSentence}>
              Select the sentence
            </Button>
          </div>
          <textarea
            ref={area}
            aria-label="Release notes draft"
            spellCheck={false}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onSelect={track}
            className="min-h-[300px] w-full flex-1 resize-none rounded-xl border bg-background p-3 text-[14.5px] leading-[1.7] outline-none selection:bg-[color-mix(in_srgb,var(--su-accent,#6366f1)_22%,transparent)] focus-visible:border-ring"
          />
          <p className="text-[12px] text-muted-foreground">Highlight some text here, then pick an action in the card. Accept replaces it; Undo puts it back.</p>
        </div>
        <aside className="@3xl:border-l @3xl:bg-card/40 @3xl:p-3">
          <WritingAssistant className="mx-auto" selection={selection} respond={sampleRespond} onAccept={(t) => replace(t)} onUndo={(original) => replace(original)} />
        </aside>
      </div>
    </div>
  );
}
