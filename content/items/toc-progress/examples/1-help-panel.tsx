"use client";

import { useRef, useState } from "react";
import { TocProgress, type TocProgressItem } from "@/components/ui/some-uiux/toc-progress/toc-progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Folding in a help panel";

const SECTIONS: { id: string; label: string; level?: 2; body: string[] }[] = [
  { id: "toc-1-start", label: "Before you start", body: ["You need an admin role on the workspace and the address of the mailbox you want to connect. Shared mailboxes work; personal ones need their owner to approve the request.", "The whole setup takes about five minutes. Nothing is imported until you confirm the last step."] },
  { id: "toc-1-connect", label: "Connect the mailbox", body: ["Open Settings, then Channels, and choose Add mailbox. Enter the address and pick who should see the conversations it creates.", "We send a short code to the mailbox. Paste it back to prove you can read it."] },
  { id: "toc-1-forward", label: "Forwarding rules", level: 2, body: ["If your mail provider cannot sign in for us, forward the mailbox to the address shown on screen instead. Keep the original sender: replies go back to them, not to you."] },
  { id: "toc-1-signature", label: "Signatures", level: 2, body: ["Each agent's signature is added below their reply. Use the placeholders for name and role so one template serves the whole team."] },
  { id: "toc-1-routing", label: "Route new conversations", body: ["Rules decide who picks up a new conversation. They run top to bottom and the first match wins, so put the narrow rules first.", "A rule can look at the sender's domain, words in the subject, or the language of the message. Anything no rule matches goes to the shared queue."] },
  { id: "toc-1-test", label: "Send a test message", body: ["Send a message to the mailbox from another account. It should appear in the queue within a minute, assigned by your rules.", "If it does not, open the mailbox's activity log: every message we fetched or skipped is listed with the reason."] },
  { id: "toc-1-help", label: "Still stuck?", body: ["Write to the support team from the help menu and include the activity log entry. We answer within one working day."] },
];
const ITEMS: TocProgressItem[] = SECTIONS.map(({ id, label, level }) => ({ id, label, level }));

export default function TocProgressHelpPanelExample() {
  const scroller = useRef<HTMLDivElement>(null);
  const [folded, setFolded] = useState("yes");

  return (
    <>
      <div className="mx-auto w-full max-w-[380px] px-4 py-8">
        <div className="overflow-hidden rounded-[14px] border border-border bg-card shadow-[0_8px_24px_-12px_rgb(0_0_0/0.18)]">
          <div className="border-b border-border px-4 py-3">
            <p className="text-[14px] font-semibold text-foreground">Help</p>
            <p className="text-[12.5px] text-muted-foreground">Connect a support mailbox</p>
          </div>
          <div className="border-b border-border px-4 py-1.5">
            <TocProgress key={folded} items={ITEMS} scrollContainer={scroller} collapsible defaultCollapsed={folded === "yes"} title="In this guide" />
          </div>
          <div ref={scroller} role="region" aria-label="Guide" tabIndex={0} className="h-[360px] overflow-y-auto overscroll-contain px-4 pt-4 pb-6 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
            <article>
              {SECTIONS.map((s) => {
                const H = s.level ? "h3" : "h2";
                return (
                  <section key={s.id} className={s.level ? "mt-5" : "mt-7 first:mt-0"}>
                    <H id={s.id} className={s.level ? "text-[13.5px] font-semibold text-foreground" : "text-[15px] font-semibold tracking-tight text-foreground"}>
                      {s.label}
                    </H>
                    {s.body.map((t, i) => (
                      <p key={i} className="mt-2 text-[13px] leading-[21px] text-muted-foreground">
                        {t}
                      </p>
                    ))}
                  </section>
                );
              })}
            </article>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Starts">
            <SegmentedControl
              aria-label="Starts"
              size="sm"
              value={folded}
              onValueChange={setFolded}
              options={[
                { value: "yes", label: "Folded" },
                { value: "no", label: "Open" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
