"use client";

import { useState } from "react";
import { ShareChatDialog, SharedLinks, type ShareMessage, type SharedLink } from "@/components/ui/some-uiux/share-chat/share-chat";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Share Chat";
export const flush = true;

const TITLE = "Pricing page copy for the team plan";

const MESSAGES: ShareMessage[] = [
  { id: "m1", role: "user", text: "Write three headline options for the team plan pricing page. Keep them under eight words." },
  { id: "m2", role: "assistant", text: "1. Everyone on one plan, billed once.  2. Seats that grow with your team.  3. One workspace, every teammate." },
  { id: "m3", role: "user", text: "Go with the second. Now a two-line subhead that mentions the 14-day trial." },
  { id: "m4", role: "assistant", text: "Add people as you hire and pay only for active seats. Try every feature free for 14 days, no card needed." },
];
const LATER: ShareMessage[] = [
  { id: "m5", role: "user", text: "Shorter, and drop “no card needed”." },
  { id: "m6", role: "assistant", text: "Pay only for active seats. Every feature, free for 14 days." },
];

const OTHERS: SharedLink[] = [
  { id: "l2", title: "Quarterly churn analysis", url: "https://chat.example.com/s/7Hq2xLm9", createdAt: "2026-12-03T10:12:00Z", messageCount: 14 },
  { id: "l3", title: "Onboarding email sequence, v2 with a much longer title that has to truncate on a phone", url: "https://chat.example.com/s/Kp4Rt8Zc", createdAt: "2026-11-21T16:40:00Z", messageCount: 9 },
];

const wait = (ms: number) => {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
};

export default function ShareChatExample() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(MESSAGES);
  const [link, setLink] = useState<SharedLink | null>(null);
  const [others, setOthers] = useState(OTHERS);
  const [fail, setFail] = useState(false);
  const [n, setN] = useState(0);

  const snapshot = async (showName: boolean, id = `l${n + 10}`) => {
    await wait(700);
    if (fail) throw new Error("The link couldn't be saved. Check your connection and try again.");
    setN((x) => x + 1);
    setLink({ id, title: TITLE, url: `https://chat.example.com/s/Vb6nQ3W${n}`, createdAt: "2026-12-12T09:30:00Z", messageCount: messages.length, showName });
  };

  const all = link ? [link, ...others] : others;

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[600px] flex-col gap-4">
        <div className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-medium">{TITLE}</span>
            <span className="block text-[12px] text-muted-foreground tabular-nums">{`${messages.length} messages${link ? " · shared" : ""}`}</span>
          </span>
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            Share
          </Button>
        </div>
        <SharedLinks
          links={all}
          onRevoke={async (l) => {
            await wait(500);
            if (fail) throw new Error("Couldn't revoke the link. Try again.");
            if (l.id === link?.id) setLink(null);
            else setOthers((o) => o.filter((x) => x.id !== l.id));
          }}
          onOpenChat={(l) => l.id === link?.id && setOpen(true)}
        />
        <ShareChatDialog
          open={open}
          onOpenChange={setOpen}
          title={TITLE}
          messages={messages}
          link={link}
          author="Dana Ortiz"
          onCreate={(o) => snapshot(o.showName)}
          onUpdate={(o) => snapshot(o.showName, link?.id)}
          onRevoke={async () => {
            await wait(500);
            if (fail) throw new Error("Couldn't turn the link off. Try again.");
            setLink(null);
          }}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={messages.length > MESSAGES.length} onClick={() => setMessages([...MESSAGES, ...LATER])}>
            Add 2 messages to the chat
          </Button>
          <Button size="sm" variant="secondary" onClick={() => (setMessages(MESSAGES), setLink(null), setOthers(OTHERS))}>
            Reset
          </Button>
        </div>
        <PanelControls>
          <PanelRow label="Fail requests">
            <Switch aria-label="Fail requests" checked={fail} onCheckedChange={setFail} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
