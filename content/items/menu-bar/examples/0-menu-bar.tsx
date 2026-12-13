"use client";

import { useState } from "react";
import { MenuBar, type MenuBarMenu } from "@/components/ui/some-uiux/menu-bar/menu-bar";
import type { MenuItem } from "@/components/ui/some-uiux/menu";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Progress } from "@/components/ui/some-uiux/progress";
import { StatusDot } from "@/components/ui/some-uiux/status-dot";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Menu Bar";

const MODELS = ["atlas-2-pro", "atlas-2-mini", "nova-3"];
const CHATS = ["Refund policy rewrite", "Q4 churn analysis", "Onboarding email sequence for trial users who never invited a teammate"];

interface Message {
  id: number;
  from: "you" | "relay";
  text: string;
}

const FIRST: Message[] = [
  { id: 1, from: "you", text: "Rewrite our refund policy so a trial user can read it in under a minute." },
  {
    id: 2,
    from: "relay",
    text: "Here is a shorter version: you can cancel within 14 days of paying for a full refund. After that, monthly plans stop at the end of the period and annual plans refund the unused months.",
  },
];

const Mark = () => (
  <span aria-hidden className="mt-px grid size-5 flex-none place-items-center rounded-[6px] bg-foreground text-[10px] font-semibold text-background">
    R
  </span>
);

export default function MenuBarExample() {
  const [sidebar, setSidebar] = useState(true);
  const [usage, setUsage] = useState(false);
  const [density, setDensity] = useState("comfortable");
  const [model, setModel] = useState("atlas-2-pro");
  const [running, setRunning] = useState(false);
  const [messages, setMessages] = useState(FIRST);
  const [draft, setDraft] = useState("");
  const [last, setLast] = useState<string | null>(null);

  const send = () => {
    if (running) return;
    const text = draft.trim() || "Add one line about what happens to unused credits.";
    setMessages((m) => [...m, { id: m.length + 1, from: "you", text }]);
    setDraft("");
    setRunning(true);
  };
  const stop = () => {
    if (!running) return;
    setMessages((m) => [...m, { id: m.length + 1, from: "relay", text: "Stopped before finishing. Send again to get the full answer." }]);
    setRunning(false);
  };

  const menus: MenuBarMenu[] = [
    {
      id: "app",
      label: "Relay",
      strong: true,
      items: [
        { id: "app-sec", items: [{ id: "about", label: "About Relay" }, { id: "settings", label: "Settings…", shortcut: "⌘," }] },
        { id: "app-end", items: [{ id: "quit", label: "Quit Relay", shortcut: "⌘Q" }] },
      ],
    },
    {
      id: "file",
      label: "File",
      items: [
        {
          id: "file-new",
          items: [
            { id: "new-chat", label: "New chat", shortcut: "⌘N" },
            { id: "new-agent", label: "New agent…", shortcut: "⇧⌘N" },
            { id: "recent", label: "Open recent", items: CHATS.map((c, i) => ({ id: `recent-${i}`, label: c })) },
          ],
        },
        {
          id: "file-out",
          items: [
            { id: "export", label: "Export transcript…", shortcut: "⌘E" },
            { id: "close", label: "Close window", shortcut: "⌘W" },
          ],
        },
      ],
    },
    {
      id: "edit",
      label: "Edit",
      items: [
        { id: "edit-hist", items: [{ id: "undo", label: "Undo", shortcut: "⌘Z" }, { id: "redo", label: "Redo", shortcut: "⇧⌘Z", disabled: true }] },
        { id: "edit-clip", items: [{ id: "cut", label: "Cut", shortcut: "⌘X" }, { id: "copy", label: "Copy", shortcut: "⌘C" }, { id: "paste", label: "Paste", shortcut: "⌘V" }] },
        { id: "edit-find", items: [{ id: "find", label: "Find in chat…", shortcut: "⌘F" }] },
      ],
    },
    {
      id: "view",
      label: "View",
      items: [
        {
          id: "view-panels",
          label: "Panels",
          items: [
            { id: "sidebar", label: "Sidebar", kind: "checkbox", checked: sidebar, shortcut: "⌘\\" },
            { id: "usage", label: "Token usage", kind: "checkbox", checked: usage },
          ],
        },
        {
          id: "view-density",
          label: "Density",
          items: [
            { id: "comfortable", label: "Comfortable", kind: "radio", checked: density === "comfortable" },
            { id: "compact", label: "Compact", kind: "radio", checked: density === "compact" },
          ],
        },
      ],
    },
    {
      id: "run",
      label: "Run",
      items: [
        {
          id: "run-ctl",
          items: [
            { id: "send", label: "Send prompt", shortcut: "⌘↵", disabled: running },
            { id: "stop", label: "Stop", shortcut: "⌘.", disabled: !running },
          ],
        },
        { id: "run-model", items: [{ id: "model", label: "Model", items: MODELS.map((m) => ({ id: `model:${m}`, label: m, kind: "radio" as const, checked: model === m })) }] },
      ],
    },
    { id: "window", label: "Window", disabled: true, items: [] },
    {
      id: "help",
      label: "Help",
      items: [
        { id: "shortcuts", label: "Keyboard shortcuts", shortcut: "⌘/" },
        { id: "notes", label: "Release notes" },
      ],
    },
  ];

  const onSelect = (item: MenuItem, menu: MenuBarMenu) => {
    if (item.id === "sidebar") setSidebar((v) => !v);
    else if (item.id === "usage") setUsage((v) => !v);
    else if (item.id === "comfortable" || item.id === "compact") setDensity(item.id);
    else if (item.id.startsWith("model:")) setModel(item.id.slice(6));
    else if (item.id === "send") send();
    else if (item.id === "stop") stop();
    setLast(`${menu.label} › ${typeof item.label === "string" ? item.label : item.id}`);
  };

  const compact = density === "compact";

  return (
    <div className="overflow-hidden rounded-[12px] border border-border bg-card">
      <MenuBar
        aria-label="Relay"
        menus={menus}
        onSelect={onSelect}
        start={<Mark />}
        end={<span className="hidden text-[12.5px] text-muted-foreground tabular-nums sm:inline">14:20</span>}
      />
      <div className="flex h-[23rem]">
        {sidebar && (
          <div className="hidden w-48 flex-none flex-col gap-0.5 border-r border-border p-2 sm:flex">
            <p className="m-0 px-2 pt-1 pb-1.5 text-[11px] font-medium text-muted-foreground">Chats</p>
            {CHATS.map((c, i) => (
              <p key={c} className={cn("m-0 truncate rounded-[7px] px-2 py-1.5 text-[12.5px]", i === 0 ? "bg-foreground/[0.06] font-medium" : "text-foreground/90")}>
                {c}
              </p>
            ))}
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-10 flex-none items-center gap-2 border-b border-border px-4">
            <p className="m-0 min-w-0 flex-1 truncate text-[13px] font-medium">{CHATS[0]}</p>
            {running && (
              <span className="flex flex-none items-center gap-1.5 text-[12px] text-muted-foreground">
                <StatusDot state="busy" label={false} />
                Writing
              </span>
            )}
          </div>
          {usage && (
            <div className="flex flex-none items-center gap-3 border-b border-border bg-foreground/[0.02] px-4 py-2 text-[12px] text-muted-foreground">
              <span className="flex-none tabular-nums">48,210 in · 9,804 out</span>
              <Progress aria-label="Daily budget used" value={29} size="sm" format={() => "$0.29 of $1"} className="min-w-0 flex-1" />
            </div>
          )}
          <ol className={cn("m-0 flex min-h-0 flex-1 list-none flex-col overflow-y-auto", compact ? "gap-2 p-3 text-[12.5px] leading-[1.45]" : "gap-4 p-4 text-[13px] leading-[1.55]")}>
            {messages.map((m) =>
              m.from === "you" ? (
                <li key={m.id} className={cn("ml-auto max-w-[85%] rounded-[12px] bg-foreground/[0.06]", compact ? "px-2.5 py-1.5" : "px-3 py-2")}>
                  <span className="sr-only">You: </span>
                  {m.text}
                </li>
              ) : (
                <li key={m.id} className="flex max-w-[92%] gap-2.5">
                  <Mark />
                  <p className="m-0 min-w-0">
                    <span className="sr-only">Relay: </span>
                    {m.text}
                  </p>
                </li>
              ),
            )}
          </ol>
          <div className={cn("flex flex-none flex-col gap-2 border-t border-border", compact ? "p-2.5" : "p-3")}>
            <div className="flex items-center gap-2">
              <input
                aria-label="Message"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
                }}
                placeholder="Message Relay"
                className="h-8 min-w-0 flex-1 rounded-[9px] border border-border bg-background px-3 text-[13px] outline-none placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring focus-visible:outline-solid"
              />
              {running ? (
                <Button size="sm" variant="secondary" onClick={stop}>
                  Stop
                </Button>
              ) : (
                <Button size="sm" onClick={send}>
                  Send
                </Button>
              )}
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <Badge size="sm">{model}</Badge>
              <p role="status" className="m-0 min-w-0 flex-1 text-[12px] text-muted-foreground">
                {last ? `Picked ${last}` : "Tab to the bar: ← → move between menus, ↓ opens one."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
