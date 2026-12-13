"use client";

import { useState } from "react";
import { ProviderKeys, type KeyTestResult, type ModelProvider, type ProviderKey, type ProxyKey } from "@/components/ui/some-uiux/provider-keys/provider-keys";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Provider Keys";

/** A fixed clock so the demo reads the same everywhere: December 12, 2026, 10:30 UTC. */
const NOW = Date.UTC(2026, 11, 12, 10, 30);
const ago = (min: number) => new Date(NOW - min * 60_000).toISOString();

const PROVIDERS: ModelProvider[] = [
  { id: "arcwell", name: "Arcwell", keyPrefix: "arc-" },
  { id: "lumen", name: "Lumen", keyPrefix: "lum_" },
  { id: "vela", name: "Vela", keyPrefix: "vela-" },
  { id: "corvid", name: "Corvid", keyPrefix: "cv-" },
  { id: "northstar", name: "Northstar (self-hosted)", monogram: "Ns" },
];

const KEYS: ProviderKey[] = [
  { id: "k1", providerId: "arcwell", name: "Production", prefix: "arc-", last4: "9f2a", scope: "All projects", limit: { amount: 1000, spent: 412.8 }, lastUsed: ago(2), status: "ok" },
  { id: "k2", providerId: "arcwell", name: "Staging", prefix: "arc-", last4: "71c0", scope: "Staging", limit: null, lastUsed: ago(5 * 60 + 12), status: "ok" },
  { id: "k3", providerId: "lumen", name: "Production", prefix: "lum_", last4: "c4e8", scope: "Support agent", limit: { amount: 500, spent: 431.2 }, lastUsed: ago(3 * 24 * 60), status: "failing", statusMessage: "401: the provider revoked this key" },
  { id: "k4", providerId: "vela", name: "Research", prefix: "vela-", last4: "0b37", scope: "Research assistant", limit: { amount: 250, spent: 0 }, lastUsed: null, status: "untested" },
];

const PROXIES: ProxyKey[] = [
  {
    id: "p1",
    name: "Support agent",
    providerKeyId: "k1",
    last4: "a81c",
    createdBy: "Mara Lindqvist",
    lastUsed: ago(4),
    limits: [
      { kind: "cost", quota: 50, used: 38.2, window: "day" },
      { kind: "requests", quota: 1000, used: 820, window: "hour" },
    ],
  },
  { id: "p2", name: "Mobile app beta", providerKeyId: "k3", last4: "5d19", createdBy: "Jonas Berg", lastUsed: ago(3 * 24 * 60 + 40), limits: [{ kind: "requests", quota: 50_000, used: 12_400, window: "day" }] },
  { id: "p3", name: "Eval harness", providerKeyId: "k2", last4: "e602", createdBy: "Priya Raman", lastUsed: ago(26 * 60), limits: [] },
];

const SCOPES = ["All projects", "Production", "Staging", "Support agent", "Research assistant"];
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
type Data = "keys" | "empty" | "loading";
type Outcome = "ok" | "fail";

export default function ProviderKeysExample() {
  const [data, setData] = useState<Data>("keys");
  const [outcome, setOutcome] = useState<Outcome>("ok");
  const settle = async (ms: number) => {
    await wait(ms);
    if (outcome === "fail") throw new Error("The key vault did not answer. Nothing was changed.");
  };
  // Replaced keys pass; the revoked Lumen key keeps failing until it is replaced.
  const [replaced, setReplaced] = useState<string[]>([]);
  const onTest = async (key: ProviderKey): Promise<KeyTestResult> => {
    await wait(900);
    if (key.status === "failing" && !replaced.includes(key.id)) return { ok: false, message: "401: the provider revoked this key" };
    return { ok: true, latencyMs: 140 + ((key.last4.charCodeAt(0) * 7) % 260) };
  };
  return (
    <>
      <div className="mx-auto w-full max-w-[860px] px-1 py-6 sm:px-0">
        <ProviderKeys
          key={data}
          providers={PROVIDERS}
          defaultKeys={data === "keys" ? KEYS : []}
          defaultProxyKeys={data === "keys" ? PROXIES : []}
          scopes={SCOPES}
          now={NOW}
          loading={data === "loading"}
          onTest={onTest}
          onAddKey={() => settle(600)}
          onUpdateKey={async (key, change) => {
            await settle(500);
            if (change.key) setReplaced((r) => [...r, key.id]);
          }}
          onDeleteKey={() => settle(500)}
          onRevokeProxyKey={() => settle(500)}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              size="sm"
              aria-label="Data"
              value={data}
              onValueChange={(v) => setData(v as Data)}
              options={[
                { value: "keys", label: "Keys" },
                { value: "empty", label: "Empty" },
                { value: "loading", label: "Loading" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Actions">
            <SegmentedControl
              size="sm"
              aria-label="Actions"
              value={outcome}
              onValueChange={(v) => setOutcome(v as Outcome)}
              options={[
                { value: "ok", label: "Succeed" },
                { value: "fail", label: "Fail" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
