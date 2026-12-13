"use client";

import { useState } from "react";
import { Dropdown, DropdownAvatarButton, DropdownButton, DropdownHeader, DropdownIconButton } from "@/components/ui/some-uiux/dropdown";

export const title = "Dropdown";
export const flush = true;

const Book = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d="M3.5 12.5v-9a1 1 0 0 1 1-1h8v10h-8a1 1 0 0 0-1 1 1 1 0 0 0 1 1h8M6 12.5v-1" />
  </svg>
);

const Spark = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="#6d5bd0" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
    <path d="M8 1.5v13M1.5 8h13M3.4 3.4l9.2 9.2M12.6 3.4l-9.2 9.2M5.2 2.2l5.6 11.6M10.8 2.2 5.2 13.8M2.2 5.2l11.6 5.6M2.2 10.8l11.6-5.6" />
  </svg>
);

const FILES = ["research-notes.md", "agent-prompt.txt", "eval-results.csv"];
const MODELS = ["Atlas 5", "Atlas Max 5", "Atlas Mini 5"];

export default function DropdownExample() {
  const [last, setLast] = useState<string | null>(null);
  const [model, setModel] = useState(MODELS[0]!);
  const [notify, setNotify] = useState(true);
  const pick = (label: unknown) => setLast(String(label));
  return (
    <div className="mx-auto flex w-full max-w-[418px] flex-col items-stretch gap-8 px-4 pt-[46px] pb-[46px]">
      <div className="-ml-1.5 flex flex-wrap items-center gap-x-[29px] gap-y-3">
        <span className="relative top-0.5 flex">
        <Dropdown
          aria-label="Account"
          trigger={<DropdownAvatarButton name="Noor Haddad" email="noor@somedev.io" status="online" />}
          header={<DropdownHeader name="Noor Haddad" email="noor@somedev.io" status="online" />}
          items={[
            { id: "profile", label: "Profile" },
            { id: "settings", label: "Settings" },
            { id: "notify", kind: "toggle", label: "Notifications", checked: notify },
            { id: "docs", kind: "link", label: "Docs", href: "#docs", external: true },
          ]}
          onSelect={(item, e) => {
            if (item.id === "notify") setNotify((v) => !v);
            else { e.preventDefault(); pick(item.label); }
          }}
        />
        </span>
        <Dropdown
          aria-label="Model"
          trigger={<DropdownButton label={model} icon={<Spark />} />}
          items={MODELS.map((m) => ({ id: m, label: m }))}
          onSelect={(item) => { setModel(String(item.label)); pick(item.label); }}
        />
      </div>
      <ul className="mt-0.5 divide-y overflow-hidden rounded-xl border bg-card">
        {FILES.map((f) => (
          <li key={f} className="flex items-center gap-3 pt-[5px] pb-[7px] pr-1.5 pl-4 text-[13px]">
            <span className="text-muted-foreground"><Book /></span>
            <span className="flex-1 truncate">{f}</span>
            <Dropdown
              aria-label={`${f} actions`}
              align="end"
              trigger={<DropdownIconButton aria-label={`${f} actions`} size="sm" />}
              items={[{ id: "rename", label: "Rename" }, { id: "dup", label: "Duplicate" }, { id: "del", label: "Delete" }]}
              onSelect={(item) => pick(`${item.label} ${f}`)}
            />
          </li>
        ))}
      </ul>
      <p className="-mt-0.5 text-center text-[12px] text-muted-foreground">{last ? `Picked: ${last}. Toggles keep the menu open.` : "Pick something. Toggles keep the menu open."}</p>
    </div>
  );
}
