"use client";

import { useState } from "react";
import { ApiKeys, type ApiKeyRecord, type ApiResource } from "@/components/ui/some-uiux/api-keys/api-keys";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "API keys";

const NOW = Date.parse("2026-12-12T09:30:00Z");
const RESOURCES: ApiResource[] = [
  { id: "runs", label: "Runs", description: "Start runs and read traces" },
  { id: "datasets", label: "Datasets", description: "Rows, versions and uploads" },
  { id: "prompts", label: "Prompts", description: "Templates and releases" },
  { id: "billing", label: "Billing", description: "Usage and invoices" },
];
const KEYS: ApiKeyRecord[] = [
  { id: "key_01", name: "Eval runner (prod)", prefix: "sk_live_", last4: "9f2c", access: { runs: "write", datasets: "write", prompts: "write", billing: "write" }, createdBy: { name: "Maya Okafor", avatar: "/demo/avatars/ana-costa.svg" }, createdAt: "2026-09-02T10:00:00Z", lastUsedAt: "2026-12-12T08:55:00Z", expiresAt: "2027-09-02T10:00:00Z" },
  { id: "key_02", name: "Nightly dataset sync", prefix: "sk_live_", last4: "41ab", access: { datasets: "write", runs: "read" }, createdBy: { name: "Jonah Feld", avatar: "/demo/avatars/jonah-feld.svg" }, createdAt: "2026-10-14T10:00:00Z", lastUsedAt: "2026-12-11T02:00:00Z", expiresAt: "2026-12-20T00:00:00Z" },
  { id: "key_03", name: "Dashboard (read only)", prefix: "sk_live_", last4: "d07e", access: { runs: "read", datasets: "read", prompts: "read", billing: "read" }, createdBy: { name: "Aiko Tanaka", avatar: "/demo/avatars/aiko-tanaka.svg" }, createdAt: "2026-07-01T10:00:00Z", lastUsedAt: "2026-10-30T12:00:00Z", expiresAt: null },
  { id: "key_04", name: "Hackathon prototype", prefix: "sk_test_", last4: "77c1", access: { runs: "write" }, createdBy: { name: "Ivo Brandt", avatar: "/demo/avatars/ivo-brandt.svg" }, createdAt: "2026-08-10T10:00:00Z", lastUsedAt: null, expiresAt: "2026-11-10T10:00:00Z" },
];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let seq = 5;
const hex = (n: number) => (n * 2654435761 >>> 0).toString(16).padStart(8, "0");

export default function ApiKeysExample() {
  const [keys, setKeys] = useState(KEYS);
  const [state, setState] = useState<"list" | "loading" | "fails">("list");
  return (
    <>
      <div className="w-full min-w-0 max-w-[880px]">
        <ApiKeys
          keys={keys}
          resources={RESOURCES}
          limit={10}
          now={NOW}
          loading={state === "loading"}
          onCreate={async (draft) => {
            await sleep(800);
            if (state === "fails") return { ok: false, error: "Couldn't create the key. Try again." };
            const n = seq++;
            const secret = `sk_live_${hex(n)}${hex(n + 7)}${hex(n + 13)}`;
            const key: ApiKeyRecord = { id: `key_0${n}`, name: draft.name, prefix: "sk_live_", last4: secret.slice(-4), access: draft.access, createdBy: { name: "Maya Okafor", avatar: "/demo/avatars/ana-costa.svg" }, createdAt: new Date(NOW).toISOString(), lastUsedAt: null, expiresAt: draft.expiresInDays === null ? null : new Date(NOW + draft.expiresInDays * 86_400_000).toISOString() };
            setKeys((k) => [key, ...k]);
            return { ok: true, key, secret };
          }}
          onRotate={async (id) => {
            await sleep(800);
            if (state === "fails") return { ok: false, error: "Couldn't rotate the key. Try again." };
            const n = seq++;
            const secret = `sk_live_${hex(n)}${hex(n + 3)}${hex(n + 9)}`;
            const old = keys.find((k) => k.id === id)!;
            const key = { ...old, last4: secret.slice(-4) };
            setKeys((k) => k.map((x) => (x.id === id ? key : x)));
            return { ok: true, key, secret };
          }}
          onRevoke={async (id) => {
            await sleep(700);
            if (state === "fails") return { ok: false, error: "Couldn't revoke the key. Try again." };
            setKeys((k) => k.filter((x) => x.id !== id));
            return { ok: true };
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={(x) => setState(x as typeof state)} options={[{ value: "list", label: "List" }, { value: "loading", label: "Loading" }, { value: "fails", label: "Errors" }]} />
          </PanelRow>
          <PanelRow label="Data">
            <Button size="xs" variant="secondary" onClick={() => setKeys(keys.length ? [] : KEYS)}>
              {keys.length ? "Empty" : "Reset keys"}
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
