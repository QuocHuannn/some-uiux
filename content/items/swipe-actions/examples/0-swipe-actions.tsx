"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SwipeActions, SwipeActionsRow } from "@/components/ui/some-uiux/swipe-actions/swipe-actions";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Swipe Actions";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Archive = () => (
  <svg {...S}>
    <rect x="2" y="3" width="12" height="3" rx="1" />
    <path d="M3 6v6.5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V6M6.5 9h3" />
  </svg>
);
const Trash = () => (
  <svg {...S}>
    <path d="M2.75 4.25h10.5M6.25 4.25V3a.75.75 0 0 1 .75-.75h2a.75.75 0 0 1 .75.75v1.25M4.25 4.25l.6 8.5a1 1 0 0 0 1 .93h4.3a1 1 0 0 0 1-.93l.6-8.5" />
  </svg>
);
const Unread = () => (
  <svg {...S}>
    <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
    <path d="m2.5 4.5 5.5 4 5.5-4" />
  </svg>
);

interface Message {
  id: string;
  from: string;
  time: string;
  subject: string;
  preview: string;
}

const INBOX: Message[] = [
  { id: "a", from: "Lena Brandt", time: "9:41", subject: "Launch checklist for the support agent", preview: "QA signed off. Two billing questions left before Thursday." },
  { id: "b", from: "Kofi Mensah", time: "8:15", subject: "Invoice 2048 for the eval cluster", preview: "$4,280.00 is due on October 3. The PDF is attached." },
  { id: "c", from: "Ines Duarte", time: "Yesterday", subject: "Research readout moved to Friday", preview: "Room 4B, 2:00 to 3:30. Interview clips are in the deck." },
  { id: "d", from: "Hiro Tanaka", time: "Mon", subject: "Design crit notes", preview: "Navigation feedback, with an owner for each follow-up." },
];

export default function SwipeActionsExample() {
  const [messages, setMessages] = useState(INBOX);
  const [unread, setUnread] = useState<string[]>(["a", "b"]);
  const [last, setLast] = useState<{ verb: string; message: Message } | null>(null);

  const remove = (m: Message, verb: string) => {
    setLast({ verb, message: m });
    setMessages((list) => list.filter((x) => x.id !== m.id));
  };
  const undo = () => {
    if (!last) return;
    // Back in its place: the inbox order, keeping only what is still there plus the restored message.
    setMessages((list) => INBOX.filter((x) => x.id === last.message.id || list.some((y) => y.id === x.id)));
    setLast(null);
  };

  return (
    <div className="mx-auto grid w-full max-w-md gap-3 p-4 sm:p-6">
      <div className="flex items-baseline justify-between px-1">
        <h3 className="text-[15px] font-semibold">Inbox</h3>
        <span className="text-[12.5px] text-muted-foreground tabular-nums">{messages.length} left to triage</span>
      </div>
      <SwipeActions label="Inbox">
        {messages.map((m) => {
          const isUnread = unread.includes(m.id);
          return (
            <SwipeActionsRow
              key={m.id}
              label={m.subject}
              leading={[{ label: isUnread ? "Read" : "Unread", icon: <Unread />, tone: "accent", keepRow: true, onSelect: () => setUnread((u) => (isUnread ? u.filter((x) => x !== m.id) : [...u, m.id])) }]}
              trailing={[
                { label: "Archive", icon: <Archive />, onSelect: () => remove(m, "Archived") },
                { label: "Delete", icon: <Trash />, tone: "danger", onSelect: () => remove(m, "Deleted") },
              ]}
            >
              <div className="flex min-w-0 items-start gap-3">
                <Avatar label={m.from} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className={cn("truncate text-[13.5px]", isUnread ? "font-semibold" : "font-medium")}>{m.from}</span>
                    {isUnread && <span className="size-1.5 flex-none rounded-full bg-[color:var(--su-accent,var(--primary))]" aria-label="Unread" role="img" />}
                    <span className="ms-auto flex-none text-[12px] text-muted-foreground">{m.time}</span>
                  </div>
                  <p className="truncate text-[13px]">{m.subject}</p>
                  <p className="truncate text-[12.5px] text-muted-foreground">{m.preview}</p>
                </div>
              </div>
            </SwipeActionsRow>
          );
        })}
      </SwipeActions>
      <div className="flex min-h-8 items-center gap-2 px-1 text-[12.5px] text-muted-foreground" aria-live="polite">
        {last ? (
          <>
            <span className="min-w-0 truncate">
              {last.verb} “{last.message.subject}”.
            </span>
            <Button variant="quiet" size="sm" onClick={undo} className="text-foreground">
              Undo
            </Button>
          </>
        ) : messages.length === 0 ? (
          <>
            <span>Inbox zero.</span>
            <Button variant="quiet" size="sm" onClick={() => setMessages(INBOX)} className="text-foreground">
              Bring them back
            </Button>
          </>
        ) : (
          "Swipe a message left or right, or use its menu."
        )}
      </div>
    </div>
  );
}
