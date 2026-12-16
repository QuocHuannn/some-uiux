"use client";

import { PromptStudio, type StudioVersion } from "@/components/ui/some-uiux/prompt-studio/prompt-studio";

export const title = "Your prompt";

const VERSIONS: StudioVersion[] = [
  {
    id: "b",
    label: "v2",
    message: "Ask for the order number",
    author: { name: "Lena Okafor" },
    createdAt: "2026-12-01T08:00:00Z",
    system: "You sort incoming messages for a plant nursery into one of: {{labels}}. Answer with the label only.",
    user: "Message from {{customer}}: {{message}}",
  },
  {
    id: "a",
    label: "v1",
    message: "First version",
    author: { name: "Sam Whitlock" },
    createdAt: "2026-11-24T08:00:00Z",
    system: "Sort messages into: {{labels}}.",
    user: "{{message}}",
  },
];

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

export default function PromptStudioYourPrompt() {
  return (
    <PromptStudio
      className="mx-auto"
      name="Message triage, a classifier with a long name that has to truncate in the header"
      versions={VERSIONS}
      productionId={null}
      variables={["labels", "customer", "message"]}
      testCases={[
        { id: "order", label: "Late order", values: { labels: "delivery, plant care, refund, other", customer: "Ruth", message: "My monstera was due Tuesday and still has not arrived." } },
        { id: "care", label: "Yellow leaves", values: { labels: "delivery, plant care, refund, other", customer: "Kofi", message: "The leaves on my fern are turning yellow at the tips." } },
        { id: "blank", label: "Empty", values: { labels: "delivery, plant care, refund, other", customer: "", message: "" } },
      ]}
      models={[{ id: "kestrel-k2", name: "Kestrel K2", input: 0.3, output: 1.2, defaultThinking: "low" }]}
      onRun={async (request, signal) => {
        await wait(600, signal);
        const m = request.rendered.user.toLowerCase();
        return m.includes("arrived") ? "delivery" : m.includes("leaves") ? "plant care" : "other";
      }}
    />
  );
}
