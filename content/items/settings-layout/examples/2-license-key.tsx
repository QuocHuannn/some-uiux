"use client";

import { useState } from "react";
import { LicenseKeySettings, type LicenseKey } from "@/components/ui/some-uiux/blocks/settings/settings-license-key";

export const title = "License key: featured";
export const flush = true;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const block = () => Math.random().toString(16).slice(2, 6).toUpperCase().padEnd(4, "0");

const INITIAL: LicenseKey[] = [
  { id: "lk1", key: "NW-7F2A-91BC-4C0D", display: "NW-****-****-4C0D", status: "active", createdAt: "2026-11-07T10:00:00Z", expiresAt: null, label: "Pro lifetime" },
];

export default function LicenseKeyExample() {
  const [keys, setKeys] = useState(INITIAL);
  const [log, setLog] = useState<string | null>(null);
  return (
    <div className="p-4">
      <div className="rounded-2xl border bg-background p-6">
        <LicenseKeySettings
          layout="featured"
          keys={keys}
          plan="Pro lifetime"
          hint="Keep it in .env.local or your CI secrets, never in git."
          locale="en-US"
          usage={{
            label: "Searches today",
            used: 212,
            limit: 1000,
            note: "Resets at midnight UTC.",
            stats: [
              { label: "Installs · 30 days", value: "14" },
              { label: "Calls · 30 days", value: "212" },
            ],
          }}
          onKeyRevealed={(_, cause) => setLog(cause === "copy" ? "Key copied" : "Key revealed")}
          onRegenerate={async (id) => {
            await sleep(600);
            const key = `NW-${block()}-${block()}-${block()}`;
            setKeys((ks) => ks.map((k) => (k.id === id ? { ...k, key, display: `NW-****-****-${key.slice(-4)}`, createdAt: Date.now() } : k)));
            return { ok: true, key, message: "New key issued. The old one stopped working." };
          }}
        />
        <p aria-live="polite" className="mt-3 min-h-5 text-[12.5px] text-muted-foreground">
          {log ? `Audit: ${log}` : ""}
        </p>
      </div>
    </div>
  );
}
