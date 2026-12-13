"use client";

import { useState } from "react";
import { KeyValue, envKey, type KeyValuePair } from "@/components/ui/some-uiux/key-value/key-value";

export const title = "Key Value";

const secretKey = (k: string) => /(KEY|SECRET|PASSWORD|TOKEN)$/i.test(k);

export default function KeyValueExample() {
  const [env, setEnv] = useState<KeyValuePair[]>([
    { key: "MODEL", value: "atlas-2-mini" },
    { key: "MAX_OUTPUT_TOKENS", value: "4096" },
    { key: "PROVIDER_API_KEY", value: "demo-key-not-real-4f9a" },
  ]);
  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
      <div className="grid min-w-0 content-start gap-1.5">
        <span id="kv-env" className="text-[13px] font-medium">
          Environment variables
        </span>
        <p className="text-[12px] text-muted-foreground">Paste a .env file into a key to fill many rows. Names become UPPER_CASE; secrets are masked.</p>
        <KeyValue
          aria-labelledby="kv-env"
          value={env}
          onValueChange={setEnv}
          formatKey={envKey}
          sensitive={secretKey}
          maxItems={12}
          textMode
          addLabel="Add variable"
          keyPlaceholder="NAME"
          className="mt-1.5"
        />
      </div>
      <div className="grid min-w-0 content-start gap-1.5">
        <span id="kv-headers" className="text-[13px] font-medium">
          Request headers
        </span>
        <p className="text-[12px] text-muted-foreground">Sent with every tool call. Header names may not contain spaces.</p>
        <KeyValue
          aria-labelledby="kv-headers"
          defaultValue={[
            { key: "Content-Type", value: "application/json" },
            { key: "X-Request-Source", value: "agent-runner" },
            { key: "content-type", value: "text/plain" },
          ]}
          keyLabel="Header"
          keyPlaceholder="X-Header"
          allowDuplicateKeys={false}
          validateKey={(k, all) => (/\s/.test(k) ? "No spaces in a header name" : all.filter((p) => p.key.toLowerCase() === k.toLowerCase()).length > 1 ? "Header names ignore case: this one repeats" : null)}
          addLabel="Add header"
          className="mt-1.5"
        />
      </div>
      <div className="grid min-w-0 content-start gap-1.5">
        <span id="kv-meta" className="text-[13px] font-medium">
          Run metadata (read-only)
        </span>
        <KeyValue
          aria-labelledby="kv-meta"
          readOnly
          defaultValue={[
            { key: "run_id", value: "run_8f2c41" },
            { key: "dataset", value: "support-tickets-v3" },
            { key: "notes", value: "Re-run after the retrieval fix. Compare against the 12 Nov baseline before shipping." },
          ]}
          className="mt-1.5"
        />
      </div>
      <div className="grid min-w-0 content-start gap-1.5">
        <span id="kv-empty" className="text-[13px] font-medium">
          Labels
        </span>
        <KeyValue aria-labelledby="kv-empty" defaultValue={[]} emptyText="No labels on this dataset" addLabel="Add label" keyPlaceholder="team" valuePlaceholder="evals" className="mt-1.5" />
      </div>
    </div>
  );
}
