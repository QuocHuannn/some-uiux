"use client";

import { useState } from "react";
import { Passkeys, type Passkey, type PasskeyResult } from "@/components/ui/some-uiux/passkeys/passkeys";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Passkeys";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const NOW = "2026-12-12T09:00:00Z";
const START: Passkey[] = [
  { id: "pk_1", name: "Work laptop", kind: "synced", device: "Laptop · Browser", createdAt: "2026-03-04T10:12:00Z", lastUsedAt: "2026-12-12T07:41:00Z" },
  { id: "pk_2", name: "Phone", kind: "device", device: "Phone", createdAt: "2026-08-19T18:30:00Z", lastUsedAt: "2026-12-09T21:02:00Z" },
  { id: "pk_3", name: "Backup security key", kind: "security-key", createdAt: "2026-05-27T09:00:00Z", lastUsedAt: null },
];

type Mode = "list" | "empty" | "loading" | "unsupported";

export default function PasskeysExample() {
  const [list, setList] = useState(START);
  const [mode, setMode] = useState<Mode>("list");
  const [prompt, setPrompt] = useState<"ok" | "cancel">("ok");

  const add = async (name: string): Promise<PasskeyResult> => {
    await sleep(1400); // the device prompt
    if (prompt === "cancel") return { ok: false, kind: "cancelled", error: "Cancelled" };
    setList((l) => [...l, { id: `pk_${l.length + 1}_${name}`, name, kind: "synced", device: "Laptop · Browser", createdAt: NOW, lastUsedAt: null }]);
    return { ok: true };
  };

  const shown = mode === "empty" ? [] : list;

  return (
    <>
      <div className="mx-auto w-full max-w-[600px] py-6">
        <Passkeys
          passkeys={shown}
          loading={mode === "loading"}
          supported={mode !== "unsupported"}
          suggestedName="Work laptop 2"
          now={NOW}
          max={10}
          onAdd={async (n) => {
            const r = await add(n);
            if (r.ok && mode === "empty") setMode("list");
            return r;
          }}
          onRename={async (id, name) => {
            await sleep(500);
            if (list.some((p) => p.id !== id && p.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: "Another passkey has this name." };
            setList((l) => l.map((p) => (p.id === id ? { ...p, name } : p)));
            return { ok: true };
          }}
          onRemove={async (id) => {
            await sleep(700);
            setList((l) => l.filter((p) => p.id !== id));
            return { ok: true };
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as Mode)}
              options={[
                { value: "list", label: "List" },
                { value: "empty", label: "Empty" },
                { value: "loading", label: "Loading" },
                { value: "unsupported", label: "Unsupported" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Device prompt">
            <SegmentedControl aria-label="Device prompt" size="sm" value={prompt} onValueChange={(v) => setPrompt(v as "ok" | "cancel")} options={[{ value: "ok", label: "Confirmed" }, { value: "cancel", label: "Cancelled" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
