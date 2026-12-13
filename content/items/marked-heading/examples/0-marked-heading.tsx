"use client";

import { useState } from "react";
import { MarkedHeading, type MarkKind, type NoteCorner } from "@/components/ui/some-uiux/marked-heading";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { INK } from "./_ink";

export const title = "Marked Heading";
export const flush = true;

const COPY = {
  en: { heading: (mark: MarkKind) => `Find [every note]{select} you [ever wrote]{${mark}}.`, note: "One search, all of it" },
  vi: { heading: (mark: MarkKind) => `Tìm lại [mọi ghi chú]{select} bạn [từng viết]{${mark}}.`, note: "Một ô tìm cho tất cả" },
};

export default function MarkedHeadingExample() {
  const [mark, setMark] = useState<MarkKind>("highlight");
  const [corner, setCorner] = useState<NoteCorner>("top-right");
  const [lang, setLang] = useState<"en" | "vi">("en");
  const [run, setRun] = useState(0);
  const copy = COPY[lang];
  return (
    <div className={`px-5 py-12 sm:px-10 ${INK}`}>
      <MarkedHeading key={run} size="md" reveal={run ? "load" : "view"} note={copy.note} noteCorner={corner} wrapperClassName="max-w-[600px]">
        {copy.heading(mark)}
      </MarkedHeading>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Second mark">
            <SegmentedControl aria-label="Second mark" size="sm" value={mark} onValueChange={(v) => setMark(v as MarkKind)} options={[{ value: "highlight", label: "Highlight" }, { value: "scribble", label: "Scribble" }, { value: "circle", label: "Circle" }, { value: "accent", label: "Accent" }]} />
          </PanelRow>
          <PanelRow label="Note">
            <SegmentedControl aria-label="Note" size="sm" value={corner} onValueChange={(v) => setCorner(v as NoteCorner)} options={[{ value: "top-left", label: "Top-left" }, { value: "top-right", label: "Top-right" }, { value: "bottom-left", label: "Bottom-left" }, { value: "bottom-right", label: "Bottom-right" }]} />
          </PanelRow>
          <PanelRow label="Language">
            <SegmentedControl aria-label="Language" size="sm" value={lang} onValueChange={(v) => setLang(v as "en" | "vi")} options={[{ value: "en", label: "English" }, { value: "vi", label: "Tiếng Việt" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
