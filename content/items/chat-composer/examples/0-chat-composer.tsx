"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ChatComposer, type AttachKind, type ComposerAttachment, type ComposerModel } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Chat Composer";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const MODELS: ComposerModel[] = [
  { id: "atlas-5", name: "Atlas 5", detail: "Fast and capable" },
  { id: "atlas-max-5", name: "Atlas Max 5", detail: "Deepest reasoning" },
  { id: "nova-5", name: "Nova 5", detail: "Strong all-rounder" },
  { id: "lumen-2-pro", name: "Lumen 2 Pro", detail: "Long context" },
];
const APPS = [
  { id: "pagebook", name: "Pagebook" },
  { id: "huddle", name: "Huddle" },
  { id: "forge", name: "Forge" },
  { id: "ticketry", name: "Ticketry" },
  { id: "mail", name: "Mail" },
];
const FOLDERS = ["acme/pricing", "acme/web", "acme/docs"];
const NAMES: Record<AttachKind, string> = { file: "pricing-q4.pdf", image: "chart.png", folder: "reports", link: "acme.dev/pricing" };

export default function ChatComposerExample() {
  const [width, setWidth] = useState("640");
  const [footer, setFooter] = useState(true);
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);

  const attach = (kind: AttachKind) => {
    const id = `${kind}-${Date.now()}`;
    setAttachments((a) => [...a, { id, name: NAMES[kind], kind, size: kind === "file" ? 248_000 : undefined, progress: 0 }]);
    let p = 0;
    const tick = setInterval(() => {
      p = Math.min(1, p + 0.25);
      setAttachments((a) => a.map((x) => (x.id === id ? { ...x, progress: p } : x)));
      if (p >= 1) clearInterval(tick);
    }, 180);
  };

  return (
    <>
      <div className="flex justify-center px-4 pt-4 pb-4">
        <div className="w-full" style={{ maxWidth: Number(width) }}>
        <ChatComposer
          models={MODELS}
          apps={APPS}
          defaultConnectedApps={["pagebook"]}
          folders={FOLDERS}
          defaultFolder="acme/pricing"
          attachments={attachments}
          onAttachmentsChange={setAttachments}
          onAttach={attach}
          busy={busy}
          onStop={() => setBusy(false)}
          onSubmit={() => {
            setBusy(true);
            setTimeout(() => setBusy(false), 2400);
          }}
          dictation={{ listening, transcript: listening ? "Compare the pricing of" : undefined, onToggle: () => setListening((l) => !l) }}
          footer={footer ? undefined : false}
        />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Width">
            <SegmentedControl aria-label="Width" size="sm" value={width} onValueChange={setWidth} options={[{ value: "640", label: "640px" }, { value: "360", label: "360px" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={footer} icon={footer ? <Check /> : undefined} className={footer ? PRESSED : UNPRESSED} onClick={() => setFooter((f) => !f)}>
            Bottom row
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
