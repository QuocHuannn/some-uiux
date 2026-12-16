"use client";

import { useState, type CSSProperties } from "react";
import { AiSidePanel, type PanelPage, type PanelReply, type PanelRequest } from "@/components/ui/some-uiux/ai-side-panel/ai-side-panel";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your assistant";

const NOTES: PanelPage = {
  title: "Release 2.8 notes (draft)",
  meta: "Changelog \u00b7 Ships Thursday",
  blocks: [
    { id: "lead", type: "paragraph", label: "Lead", text: "This release has a number of different improvements and also some fixes for various problems that people reported to us over the last few weeks." },
    { id: "h-new", type: "heading", text: "New" },
    { id: "new", type: "paragraph", text: "Shared folders can now be pinned to the sidebar, and exports keep their original file names." },
  ],
};

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

async function* slowly(text: string, signal: AbortSignal) {
  for (const word of text.match(/\S+\s*/g) ?? []) {
    await wait(40, signal);
    yield word;
  }
}

async function respond({ prompt, page, signal }: PanelRequest): Promise<PanelReply> {
  await wait(400, signal);
  if (/lead|specific|vague/i.test(prompt)) {
    const lead = page.blocks.find((b) => b.id === "lead");
    if (lead?.type === "paragraph")
      return {
        text: slowly("The lead says very little. This version names the two headline changes so readers know in one line whether the release matters to them.", signal),
        change: { blockId: "lead", after: { ...lead, text: "Release 2.8 lets you pin shared folders to the sidebar and keeps file names on export, with fixes for sync conflicts and slow search." } },
      };
  }
  return { text: slowly("A long answer, streamed word by word from an async iterable so you can try Stop while it writes. Real assistants send deltas the same way, and the panel paces whatever arrives in small chunks so the text never jumps.", signal) };
}

export default function AiSidePanelYourAssistant() {
  const [log, setLog] = useState("Nothing yet.");
  return (
    <>
      <AiSidePanel
        page={NOTES}
        respond={respond}
        assistant={{ name: "Editor", model: "Kestrel K2" }}
        suggestions={["Make the lead more specific", "Write something long"]}
        onApply={(change) => setLog(`onApply: ${change.blockId}`)}
        onUndo={(change) => setLog(`onUndo: ${change.blockId}`)}
        style={{ "--su-side-panel-height": "540px" } as CSSProperties}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Last callback">
            <span className="text-[12.5px] text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
