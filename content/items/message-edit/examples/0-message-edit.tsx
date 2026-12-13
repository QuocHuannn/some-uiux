"use client";

import { useEffect, useRef, useState } from "react";
import { MessageEdit } from "@/components/ui/some-uiux/message-edit/message-edit";
import { BranchSwitcher } from "@/components/ui/some-uiux/message-branches/message-branches";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Message Edit";
export const flush = true;

interface Branch {
  ask: string;
  reply: string;
}

const FIRST: Branch = {
  ask: "Can you move the weekly sync to Thursday?",
  reply: "Done. The weekly sync is now on Thursdays at 10:00, starting this week. I sent the update to all six attendees.",
};

const replyFor = (ask: string) =>
  `Updated. I read your edit as: “${ask.length > 80 ? `${ask.slice(0, 80)}…` : ask}” The calendar invite now says so, and the attendees got the change.`;

export default function MessageEditExample() {
  const [branches, setBranches] = useState<Branch[]>([FIRST]);
  const [at, setAt] = useState(1);
  const [mode, setMode] = useState<"works" | "fails">("works");
  const [streamed, setStreamed] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const branch = branches[at - 1]!;
  const reply = streamed === null ? branch.reply : branch.reply.slice(0, streamed);

  const save = (text: string) =>
    new Promise<void>((resolve, reject) =>
      setTimeout(() => {
        if (mode === "fails") return reject(new Error("offline"));
        const next = { ask: text, reply: replyFor(text) };
        setBranches((b) => [...b, next]);
        setAt(branches.length + 1);
        resolve();
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        let n = 0;
        setStreamed(0);
        clearInterval(timer.current);
        timer.current = setInterval(() => {
          n += 6;
          if (n >= next.reply.length) {
            clearInterval(timer.current);
            setStreamed(null);
          } else setStreamed(n);
        }, 30);
      }, 700),
    );

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[600px] flex-col gap-5 rounded-2xl border bg-card px-5 py-5">
        <MessageEdit
          value={branch.ask}
          onSave={save}
          discards={1}
          extra={branches.length > 1 ? <BranchSwitcher noun="Message" value={at} count={branches.length} onValueChange={(v) => { clearInterval(timer.current); setStreamed(null); setAt(v); }} /> : undefined}
        />
        <p aria-busy={streamed !== null || undefined} className="min-h-12 text-[14.5px] leading-6 text-foreground">
          {reply}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Saving">
            <SegmentedControl
              aria-label="Saving"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as "works" | "fails")}
              options={[
                { value: "works", label: "Works" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
