"use client";

import { useCodeGate } from "@/components/auth/code-gate";
import { Icon } from "@/components/site/icons";
import { toast } from "@/components/site/toast";
import { copyPending } from "@/lib/handoff";
import { writeClipboard } from "@/lib/some-uiux/utils";

/** Copies a kit's prompt, on the sign-in gate's terms as on the kit's own page. */
export function CopyKit({ item, from, name }: { item: string; from: string; name: string }) {
  const { run } = useCodeGate({ item, kind: "kit_prompt" });
  const copy = () =>
    void run(async () => {
      const text = fetch(from).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))));
      await copyPending(text, writeClipboard);
      toast(`Prompt for ${name} copied. Paste it to your agent.`);
    }).catch(() => toast("Could not copy the prompt. Check your connection and try again."));
  return (
    <button type="button" className="site-ib" onClick={copy} aria-label={`Copy the prompt for ${name}`} title="Copy prompt">
      <Icon name="copy" />
    </button>
  );
}
