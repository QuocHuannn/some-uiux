"use client";

import { useState } from "react";
import { File, MoreHorizontal } from "lucide-react";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Menu";

const FILES = ["plan.md", "transcript.json", "eval-results.csv"];

export default function MenuExample() {
  const [model, setModel] = useState("atlas-5");
  const [tools, setTools] = useState({ search: true, code: true, browser: false });
  const [notify, setNotify] = useState(true);
  const toolCount = Object.values(tools).filter(Boolean).length;
  const noop = () => {};

  return (
    <div className="flex w-full flex-col items-center gap-[31px] pb-[31px] pt-[31px] text-[12px]">
      <div className="flex flex-col items-center gap-[11px]">
        <p className="text-muted-foreground">Actions with a submenu, single choice, multi-select</p>
        <div className="flex items-center gap-2">
          <Menu
            aria-label="More actions"
            trigger={<Button variant="secondary" icon={<MoreHorizontal />} aria-label="More actions" />}
            items={[
              { id: "rename", label: "Rename", shortcut: "F2" },
              { id: "duplicate", label: "Duplicate", shortcut: "⌘D" },
              {
                id: "move",
                label: "Move to",
                items: [
                  { id: "inbox", label: "Inbox" },
                  { id: "archive", label: "Archive" },
                ],
              },
              { id: "delete", label: "Delete", danger: true },
            ]}
            onSelect={noop}
          />
          <Menu
            role="listbox"
            aria-label="Model"
            trigger={<Button variant="secondary">{model === "atlas-5" ? "Atlas 5" : model === "atlas-max-5" ? "Atlas Max 5" : "Atlas Mini 5"}</Button>}
            items={[
              { id: "atlas-max-5", label: "Atlas Max 5", checked: model === "atlas-max-5", kind: "radio" },
              { id: "atlas-5", label: "Atlas 5", checked: model === "atlas-5", kind: "radio" },
              { id: "atlas-mini-5", label: "Atlas Mini 5", checked: model === "atlas-mini-5", kind: "radio" },
            ]}
            onSelect={(item) => setModel(item.id)}
          />
          <Menu
            aria-label="Tools"
            trigger={<Button variant="secondary">Tools · {toolCount}</Button>}
            items={[
              { id: "search", label: "Web search", kind: "checkbox", checked: tools.search },
              { id: "code", label: "Code execution", kind: "checkbox", checked: tools.code },
              { id: "browser", label: "Browser", kind: "checkbox", checked: tools.browser },
            ]}
            onSelect={(item) => setTools((t) => ({ ...t, [item.id]: !t[item.id as keyof typeof t] }))}
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-[11px]">
        <p className="text-muted-foreground">Switch rows and links</p>
        <div className="flex items-center gap-2">
          <Menu
            aria-label="Settings"
            trigger={<Button variant="secondary">Settings</Button>}
            items={[{ id: "notify", label: "Notifications", kind: "switch", checked: notify }]}
            onSelect={() => setNotify((n) => !n)}
          />
          <Menu
            aria-label="Resources"
            trigger={<Button variant="secondary">Resources</Button>}
            items={[
              { id: "docs", label: "Documentation", href: "https://example.com/docs", target: "_blank", trailing: "↗" },
              { id: "changelog", label: "Changelog", href: "https://example.com/changelog", target: "_blank", trailing: "↗" },
            ]}
            onSelect={noop}
          />
        </div>
      </div>

      <div className="flex w-full flex-col items-center gap-[11px]">
        <p className="text-muted-foreground">Right-click a row (or focus it and press Shift+F10)</p>
        <ul className="w-full max-w-[290px] divide-y overflow-hidden rounded-xl border bg-card">
          {FILES.map((name) => (
            <li key={name}>
              <Menu
                openOn="contextmenu"
                aria-label={`${name} actions`}
                trigger={
                  <div tabIndex={0} className="flex items-center gap-[10px] px-4 py-2 text-[13px] outline-none focus-visible:bg-muted">
                    <File className="size-4 text-muted-foreground" />
                    {name}
                  </div>
                }
                items={[
                  { id: "open", label: "Open" },
                  { id: "copy", label: "Copy link", shortcut: "⌘L" },
                  { id: "delete", label: "Delete", danger: true },
                ]}
                onSelect={noop}
              />
            </li>
          ))}
        </ul>
      </div>

      <p className="-mt-0.5 text-muted-foreground">Pick something. Checkbox and switch rows keep the menu open.</p>
    </div>
  );
}
