"use client";

import { SecretField } from "@/components/ui/some-uiux/secret-field/secret-field";

export const title = "Fetched on request";

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

const ROWS = [
  { name: "Order sync", note: "Your server keeps this one and sends it when asked.", parts: { head: "ord_", tail: "7c1d" }, secret: "ord_2f8a41be90d35e6b7c1d" },
  { name: "Old import job", note: "Made before keys were kept, so it cannot be shown again.", parts: { head: "ord_", tail: "e09a" }, secret: null },
] as const;

export default function SecretFieldLoadExample() {
  return (
    <div className="flex w-full max-w-md flex-col gap-5 px-4 py-10">
      {ROWS.map((r) => (
        <div key={r.name} className="flex flex-col gap-1.5">
          <div className="text-[13px] font-medium text-foreground">{r.name}</div>
          <SecretField
            label={r.name}
            revealMode="toggle"
            parts={r.parts}
            load={async (signal) => {
              await wait(1100, signal);
              return r.secret;
            }}
          />
          <p className="text-[12.5px] text-muted-foreground">{r.note}</p>
        </div>
      ))}
    </div>
  );
}
