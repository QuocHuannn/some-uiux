"use client";

import { useState } from "react";
import { ApiKeysSettings } from "@/components/ui/some-uiux/blocks/settings/settings-api-keys";
import type { ApiKey } from "@/components/ui/some-uiux/blocks/settings/settings-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "API keys";
export const flush = true;

const NOW = Date.parse("2026-11-26T12:00:00Z");
const DAY = 86_400_000;
const SCOPES = [
  { id: "read", label: "Read" },
  { id: "write", label: "Write" },
];
const INITIAL: ApiKey[] = [
  { id: "k1", name: "Production server", prefix: "nw_live", last4: "q7Tz", env: "live", scopes: ["read", "write"], createdAt: Date.parse("2026-07-29T10:00:00Z"), lastUsedAt: NOW - 3_600_000, expiresAt: null },
  { id: "k2", name: "CI", prefix: "nw_test", last4: "8LmA", env: "test", scopes: ["read"], createdAt: Date.parse("2026-09-02T10:00:00Z"), lastUsedAt: NOW - 3 * DAY, expiresAt: Date.parse("2026-11-30T12:00:00Z") },
  { id: "k3", name: "Legacy importer", prefix: "nw_live", last4: "x2Pd", env: "live", scopes: ["write"], createdAt: Date.parse("2026-04-30T10:00:00Z"), lastUsedAt: Date.parse("2026-10-16T10:00:00Z"), expiresAt: null },
];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rand = () => Math.random().toString(36).slice(2, 6);

export default function ApiKeysExample() {
  const [keys, setKeys] = useState(INITIAL);
  const [loading, setLoading] = useState(false);
  const [canReveal, setCanReveal] = useState(false);
  return (
    <>
      <div className="p-4">
      <div className="rounded-2xl border bg-background p-6">
      <ApiKeysSettings
        keys={keys}
        scopes={SCOPES}
        now={NOW}
        loading={loading}
        environments={["live", "test"]}
        // Keys stored encrypted can be shown again: each row then reveals and copies its key.
        revealKey={
          canReveal
            ? async (id) => {
                await sleep(300);
                const key = keys.find((x) => x.id === id);
                return key ? `${key.prefix}_7Hd2kQ9vXr4WbN1e${key.last4}` : null;
              }
            : undefined
        }
        onCreate={async (input) => {
          await sleep(500);
          const env = input.environment ?? "live";
          const key: ApiKey = { id: `k${Date.now()}`, name: input.name, prefix: `nw_${env}`, last4: rand(), env, scopes: input.scopes, createdAt: Date.now(), lastUsedAt: null, expiresAt: input.expiresInDays ? Date.now() + input.expiresInDays * DAY : null };
          setKeys((k) => [key, ...k]);
          return { ok: true, key, secret: `nw_${env}_${rand()}${rand()}${rand()}${rand()}${rand()}` };
        }}
        onRevoke={async (id) => {
          await sleep(400);
          setKeys((k) => k.filter((x) => x.id !== id));
          return { ok: true };
        }}
        onRename={async (id, name) => {
          await sleep(300);
          setKeys((k) => k.map((x) => (x.id === id ? { ...x, name } : x)));
          return { ok: true };
        }}
        onRotate={async (id) => {
          await sleep(500);
          const key = keys.find((x) => x.id === id)!;
          return { ok: true, key, secret: `${key.prefix}_${rand()}${rand()}${rand()}${rand()}${rand()}` };
        }}
      />
      </div>
      </div>
      <ExamplePanel>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" aria-pressed={loading} className={loading ? PRESSED : UNPRESSED} onClick={() => setLoading((l) => !l)}>
            Loading
          </Button>
          <Button size="sm" variant="secondary" aria-pressed={canReveal} className={canReveal ? PRESSED : UNPRESSED} onClick={() => setCanReveal((r) => !r)}>
            Reveal again
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
