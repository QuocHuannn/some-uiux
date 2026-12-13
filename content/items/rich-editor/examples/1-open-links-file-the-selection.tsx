"use client";

import { useState } from "react";
import { RichEditor } from "@/components/ui/some-uiux/rich-editor/rich-editor";

export const title = "Open links, file the selection";

const DOC = `The March closures are tracked in [WEB-12](/issues/WEB-12). Ridgeback Falls stays shut until the 28th, see the [park notice](https://parks.example.org/notices/ridgeback).

Select a sentence and pick Create issue to file it.`;

const IssueIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <circle cx="8" cy="8" r="5.5" />
    <circle cx="8" cy="8" r="1.25" fill="currentColor" />
  </svg>
);

export default function Example() {
  const [note, setNote] = useState("Hover WEB-12 and press Open link to route it in the app; the park notice opens in a new tab.");
  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-2.5">
      <RichEditor
        defaultValue={DOC}
        toolbar={false}
        footer={false}
        dragHandle={false}
        minHeight="0"
        className="[&_.ProseMirror]:px-5! [&_.ProseMirror]:py-4!"
        onOpenLink={(url) => {
          if (!url.startsWith("/")) return false;
          setNote(`Routed in the app to ${url}.`);
        }}
        bubbleActions={[
          {
            id: "issue",
            label: "Create issue",
            icon: <IssueIcon />,
            onSelect: ({ text }) => setNote(`Filed WEB-13: “${text.trim().slice(0, 80)}”.`),
          },
        ]}
      />
      <p role="status" className="px-0.5 text-[12.5px] text-muted-foreground">
        {note}
      </p>
    </div>
  );
}
