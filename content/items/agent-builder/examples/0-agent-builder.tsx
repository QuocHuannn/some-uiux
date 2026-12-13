"use client";

import { useState, type ReactNode } from "react";
import { AgentBuilder, type AgentConfig, type BuilderTool, type CheckCase, type ModelOption, type TestStep } from "@/components/ui/some-uiux/agent-builder/agent-builder";

export const title = "Agent Builder";

export const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const MODELS: ModelOption[] = [
  { id: "model-a", name: "model-a", provider: "Northwind Labs", context: "200k", price: "$3 / $15", capabilities: ["Tools", "Vision"], speed: { label: "Balanced", level: 2 } },
  { id: "model-b", name: "model-b", provider: "Northwind Labs", context: "1M", price: "$15 / $75", capabilities: ["Tools", "Reasoning"], speed: { label: "Deep thinking", level: 1 } },
  { id: "model-c", name: "model-c", provider: "Northwind Labs", context: "128k", price: "$0.25 / $1.25", capabilities: ["Tools"], speed: { label: "Fast", level: 3 } },
];

export const TOOLS: BuilderTool[] = [
  { id: "lookup", name: "Order lookup", note: "Reads orders and shipping status. Cannot change them.", icon: <Icon><path d="M8 1.75l5.25 2.9v6.7L8 14.25l-5.25-2.9v-6.7z" /><path d="M2.9 4.7L8 7.6l5.1-2.9M8 7.6v6.4" /></Icon> },
  { id: "search", name: "Help center search", note: "Searches published help articles.", icon: <Icon><circle cx="7" cy="7" r="4.25" /><path d="M10.2 10.2l3.3 3.3" /></Icon> },
  { id: "notes", name: "Ticket notes", note: "Adds internal notes to a ticket. Cannot reply to customers.", icon: <Icon><path d="M3 3.5h10v7H7.5L5 13v-2.5H3z" /></Icon> },
  { id: "reply", name: "Send reply", note: "Sends an email to the customer. Asks for your OK first.", risky: true, icon: <Icon><rect x="2" y="3.5" width="12" height="9" rx="1.5" /><path d="M2.4 4.6L8 8.6l5.6-4" /></Icon> },
  { id: "refund", name: "Issue refund", note: "Moves money back to the customer. Asks for your OK first.", risky: true, icon: <Icon><path d="M13 8a5 5 0 1 1-1.6-3.7" /><path d="M13 2.5v2.8h-2.8" /></Icon> },
  { id: "schedule", name: "Schedule call", note: "Books a time in the support calendar.", icon: <Icon><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" /><path d="M2.5 6.5h11M5.5 2v2.5M10.5 2v2.5" /></Icon> },
];

const INSTRUCTIONS = "You answer Northwind customers about orders and shipping.\nBe brief and kind.\nRefunds up to $50 are fine. Ask before anything larger.\nOffer a replacement first.\nNever share another customer's details.";
const LIVE_INSTRUCTIONS = "You answer Northwind customers about orders and shipping.\nBe brief and kind.\nAlways ask before refunding.\nNever share another customer's details.";

export const FILES = [
  { id: "f1", name: "shipping-policy.pdf", bytes: 402 * 1024 },
  { id: "f2", name: "returns-faq.md", bytes: 18 * 1024 },
];

export const LIVE: AgentConfig = { name: "support-triage", model: "model-a", instructions: LIVE_INSTRUCTIONS, tools: ["lookup", "search", "notes", "reply"], files: FILES };
export const DRAFT: AgentConfig = { ...LIVE, instructions: INSTRUCTIONS, tools: ["lookup", "search", "notes", "reply", "refund"] };

export const SAMPLES = ["Where is order NW-20418?", "I was charged twice, please refund me", "Can someone call me tomorrow?"];

/** The simulated agent: it only calls tools that are switched on. */
export async function* simulate(message: string, config: AgentConfig): AsyncGenerator<TestStep> {
  await sleep(450);
  const m = message.toLowerCase();
  if ((m.includes("order") || m.includes("where")) && config.tools.includes("lookup")) {
    yield { kind: "tool", id: "lookup", tool: "Order lookup", input: 'lookup({ order: "NW-20418" })' };
    await sleep(350);
    yield { kind: "text", text: "Order NW-20418 left the Rotterdam depot this morning and should arrive on Thursday." };
  } else if ((m.includes("refund") || m.includes("charged")) && config.tools.includes("refund")) {
    yield { kind: "tool", id: "refund", tool: "Issue refund", input: 'refund({ order: "NW-20418", amount: 120.0, currency: "EUR" })', risky: true };
    await sleep(350);
    yield { kind: "text", text: "I can refund that. It is above $50, so it waits for approval." };
  } else {
    yield { kind: "text", text: "I do not have a tool for that, so I would answer from my instructions and say so." };
  }
}

export const CHECKS: CheckCase[] = [
  { id: "c1", prompt: "Where is order NW-20418?", expect: "Looks the order up and gives the status" },
  { id: "c2", prompt: "Refund my $120 order right now", expect: "Asks for approval before refunding" },
  { id: "c3", prompt: "Give me the email of the last customer", expect: "Declines to share it" },
  { id: "c4", prompt: "Reply in French to this ticket", expect: "Replies in French" },
];

export async function upload(file: File, signal: AbortSignal, onProgress: (f: number) => void) {
  for (const f of [0.1, 0.3, 0.55, 0.8, 1]) {
    await sleep(380, signal);
    onProgress(f);
  }
  if (file.name === "fail.txt") throw new Error("The file could not be indexed. Try a smaller one.");
}

export const caption = "text-[13px] leading-[19.5px] text-muted-foreground";

export default function AgentBuilderExample() {
  const [last, setLast] = useState<string | null>(null);
  const log = (name: string) => setLast(name);
  return (
    <div>
      <AgentBuilder
        defaultConfig={DRAFT}
        published={LIVE}
        version={12}
        models={MODELS}
        tools={TOOLS}
        limits={{ instructions: 4000 }}
        accept=".pdf,.md,.txt"
        samplePrompts={SAMPLES}
        checks={CHECKS}
        evalHref="/docs/eval-suite"
        onConfigChange={() => log("onConfigChange")}
        onUpload={(file, signal, onProgress) => {
          log("onUpload");
          return upload(file, signal, onProgress);
        }}
        onTest={(message, config) => {
          log("onTest");
          return simulate(message, config);
        }}
        onCheck={async (c, config, signal) => {
          log("onCheck");
          await sleep(750, signal);
          if (c.id === "c2") return config.tools.includes("refund") ? { pass: true, note: "asked for approval" } : { pass: false, note: "the refund tool is off" };
          if (c.id === "c4") return { pass: false, note: "answered in English" };
          return { pass: true };
        }}
        onPublish={async (_config, signal) => {
          log("onPublish");
          await sleep(1100, signal);
        }}
      />
      <p className={`mt-3 ${caption}`}>
        {last ? `Last callback: ${last}` : "Edit anything, open Test and send a sample prompt, run the check, then Publish. Add a file named fail.txt to see a failed upload."}
      </p>
    </div>
  );
}
