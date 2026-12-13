/**
 * Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) apps/v4/app/(app)/examples/playground @4057453.
 *
 * The models, presets and pure helpers of the LLM Playground template, the code the View code sheet shows, and a
 * stand-in that streams an answer. Model and provider names are made up. Replace the stand-in with a call to your
 * own gateway: it gets the whole request and an AbortSignal, and returns text chunks.
 */
import type { ModelOption } from "@/components/ui/some-uiux/model-picker/model-picker";

export type PlaygroundMode = "chat" | "complete" | "insert" | "edit";
export type Role = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
}

export interface Params {
  temperature: number;
  topP: number;
  maxTokens: number;
}

/** Everything a run sends. Only the fields of the current mode matter. */
export interface PlaygroundState extends Params {
  mode: PlaygroundMode;
  model: string;
  system: string;
  messages: ChatMessage[];
  /** Complete: the text to continue. Insert: the text with [insert] where the model writes. Edit: the input. */
  prompt: string;
  /** Edit: what to change. */
  instruction: string;
}

export interface Preset {
  id: string;
  name: string;
  description?: string;
  state: PlaygroundState;
  /** Built-in presets can be copied, not deleted. Default false. */
  builtIn?: boolean;
}

export const MODES: { value: PlaygroundMode; label: string; hint: string }[] = [
  { value: "chat", label: "Chat", hint: "A system prompt and a conversation; the model writes the next assistant message." },
  { value: "complete", label: "Complete", hint: "The model continues your text." },
  { value: "insert", label: "Insert", hint: "The model writes the text that goes where [insert] is." },
  { value: "edit", label: "Edit", hint: "The model rewrites your input by an instruction." },
];

export const INSERT = "[insert]";

export const MODELS: ModelOption[] = [
  { id: "atlas-3-large", name: "Atlas 3 Large", provider: "Atlas", description: "Most capable, for long reasoning and tools", context: 200_000, price: { input: 12, output: 48 }, speed: "deep", tags: ["Tools", "Vision", "Reasoning"] },
  { id: "atlas-3", name: "Atlas 3", provider: "Atlas", description: "Balanced default for most prompts", context: 200_000, price: { input: 3, output: 12 }, speed: "balanced", tags: ["Tools", "Vision"], badge: "Default" },
  { id: "atlas-3-mini", name: "Atlas 3 Mini", provider: "Atlas", description: "Fast and cheap for short tasks", context: 128_000, price: { input: 0.4, output: 1.6 }, speed: "fast", tags: ["Tools"] },
  { id: "lumen-2-pro", name: "Lumen 2 Pro", provider: "Lumen", description: "Very long context", context: 1_000_000, price: { input: 2.5, output: 10 }, speed: "balanced", tags: ["Tools", "Vision", "Reasoning"] },
  { id: "lumen-2-flash", name: "Lumen 2 Flash", provider: "Lumen", context: 1_000_000, price: { input: 0.3, output: 1.2 }, speed: "fast", tags: ["Vision"], badge: "New" },
  { id: "local-8b", name: "Local 8B", provider: "Self-hosted", context: 32_000, price: { input: 0, output: 0 }, speed: "balanced", disabled: true, disabledReason: "Start the local server to use it" },
];

export const LIMITS = {
  temperature: { min: 0, max: 2, step: 0.01 },
  topP: { min: 0, max: 1, step: 0.01 },
  maxTokens: { min: 16, max: 4096, step: 16 },
};

let seq = 0;
export const msgId = () => `m${++seq}`;

const base: PlaygroundState = { mode: "chat", model: "atlas-3", system: "", messages: [], prompt: "", instruction: "", temperature: 0.7, topP: 1, maxTokens: 512 };

export const PRESETS: Preset[] = [
  {
    id: "support-reply",
    name: "Support reply",
    description: "A calm first answer to a customer, in the voice of the help desk.",
    builtIn: true,
    state: {
      ...base,
      system: "You are the support assistant for Fernhill, a team workspace. Answer in plain words, at most four short paragraphs. Never promise refunds; offer to pass the case to a person instead.",
      messages: [
        { id: "p1-1", role: "user", content: "I was charged twice for November and the second invoice says 'pending'. Can you fix it?" },
        { id: "p1-2", role: "assistant", content: "Sorry about that. A pending charge is usually a hold that drops off within three working days, but let me check your account so you do not have to wait." },
        { id: "p1-3", role: "user", content: "It has been five days already." },
      ],
      temperature: 0.4,
    },
  },
  {
    id: "summarize",
    name: "Summarize for a customer",
    description: "Turns release notes into three plain sentences.",
    builtIn: true,
    state: {
      ...base,
      model: "atlas-3-mini",
      system: "Summarize what the user pastes for a customer who has not used the product before. Three sentences, no jargon, no bullet points.",
      messages: [{ id: "p2-1", role: "user", content: "Release 4.2: order timeline view with per-step SLAs, CSV export now includes depot code, credit notes can be issued from the invoice page, faster search on large workspaces (p95 1.8s to 0.4s)." }],
      temperature: 0.3,
      maxTokens: 256,
    },
  },
  {
    id: "extract-json",
    name: "Extract order fields",
    description: "Pulls the order number, items and dates out of an email as JSON.",
    builtIn: true,
    state: {
      ...base,
      model: "atlas-3",
      system: 'Return only JSON with the keys "order", "items" (name and quantity) and "deliverBy" (ISO date). Use null for anything the email does not say.',
      messages: [{ id: "p3-1", role: "user", content: "Hi, following up on order NW-20417: we need 12 standing desks and 4 monitor arms delivered before December 9. Thanks, Theo" }],
      temperature: 0,
      maxTokens: 256,
    },
  },
  {
    id: "product-copy",
    name: "Product description",
    description: "Continues a product page in the same voice.",
    builtIn: true,
    state: { ...base, mode: "complete", model: "lumen-2-pro", prompt: "Fernhill Desk is a standing desk built for small studios. It rises from 62 to 128 cm in eight seconds, remembers four heights, and", temperature: 0.9, maxTokens: 192 },
  },
  {
    id: "fill-middle",
    name: "Fill in the middle",
    description: "Writes the missing step of a how-to.",
    builtIn: true,
    state: { ...base, mode: "insert", model: "atlas-3", prompt: "How to invite your team:\n1. Open Settings and pick Members.\n2. [insert]\n3. Each person gets an email and joins when they accept.", temperature: 0.5, maxTokens: 128 },
  },
  {
    id: "fix-grammar",
    name: "Fix grammar",
    description: "Rewrites text in standard English without changing its meaning.",
    builtIn: true,
    state: { ...base, mode: "edit", model: "atlas-3-mini", prompt: "We is going to the market tomorrow and buyed three apples for the trip, they was very cheap.", instruction: "Fix the grammar. Keep the meaning and the length.", temperature: 0.2, maxTokens: 128 },
  },
];

export const blankState = (): PlaygroundState => ({ ...base, messages: [{ id: msgId(), role: "user", content: "" }] });

/** A deep copy, so editing the playground never edits the preset. */
export const cloneState = (s: PlaygroundState): PlaygroundState => ({ ...s, messages: s.messages.map((m) => ({ ...m })) });

/** Same request? Ids of messages do not count. */
export function sameState(a: PlaygroundState, b: PlaygroundState): boolean {
  const strip = (s: PlaygroundState) => JSON.stringify({ ...s, messages: s.messages.map(({ role, content }) => ({ role, content })) });
  return strip(a) === strip(b);
}

/** What stops a run before it starts, as a sentence for the person; null when it can run. */
export function blocker(s: PlaygroundState, models: ModelOption[] = MODELS): string | null {
  const model = models.find((m) => m.id === s.model);
  if (!model) return "Pick a model.";
  if (model.disabled) return model.disabledReason ?? `${model.name} is not available.`;
  if (s.mode === "chat" && !s.messages.some((m) => m.content.trim())) return "Write a message first.";
  if (s.mode === "chat" && s.messages[s.messages.length - 1]?.role !== "user") return "The last message must be from the user.";
  if (s.mode !== "chat" && !s.prompt.trim()) return "Write some text first.";
  if (s.mode === "insert" && !s.prompt.includes(INSERT)) return `Put ${INSERT} where the model should write.`;
  if (s.mode === "edit" && !s.instruction.trim()) return "Say what to change.";
  return null;
}

/** A rough token count (about 4 characters per token), enough for a hint. */
export const approxTokens = (text: string) => (text.trim() ? Math.max(1, Math.round(text.trim().length / 4)) : 0);

export function promptTokens(s: PlaygroundState): number {
  if (s.mode === "chat") return approxTokens(s.system) + s.messages.reduce((n, m) => n + approxTokens(m.content) + 3, 0);
  return approxTokens(s.prompt) + approxTokens(s.instruction);
}

/** A "Never …" rule in the system prompt that an answer may break, with the word that tripped it. */
export interface RuleBreak {
  rule: string;
  word: string;
}

/**
 * The answer check: a plain word match, not a safety classifier. Every sentence of the system prompt that starts with
 * "Never" (or contains "never" or "do not") names a few words after the verb; an answer containing one of them, in
 * any form ("refund", "refunds", "refunded"), is reported once per rule.
 */
export function ruleBreaks(system: string, answer: string): RuleBreak[] {
  const text = answer.toLowerCase();
  const out: RuleBreak[] = [];
  for (const sentence of system.split(/(?<=[.!?;])\s+/)) {
    const m = sentence.match(/\b(?:never|do not|don't)\s+\w+\s+([^.;!?]+)/i);
    if (!m) continue;
    const word = m[1]!
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((w) => w.length > 3 && !["that", "this", "with", "your", "their", "them", "about", "anything"].includes(w))
      .find((w) => text.includes(w.replace(/(es|s|ed|ing)$/, "")));
    if (word) out.push({ rule: sentence.trim().replace(/[;,.!?]+$/, ""), word: word.replace(/(es|s|ed|ing)$/, "") });
  }
  return out;
}

/* ── View code ── */

export type CodeLanguage = "typescript" | "python" | "bash";

const json = (v: unknown, indent: string) => JSON.stringify(v, null, 2).split("\n").join(`\n${indent}`);

function body(s: PlaygroundState): Record<string, unknown> {
  const params = { model: s.model, temperature: s.temperature, top_p: s.topP, max_tokens: s.maxTokens };
  if (s.mode === "chat") return { ...params, messages: [...(s.system.trim() ? [{ role: "system", content: s.system }] : []), ...s.messages.map(({ role, content }) => ({ role, content }))] };
  if (s.mode === "insert") {
    const [prefix, suffix = ""] = s.prompt.split(INSERT);
    return { ...params, prompt: prefix, suffix };
  }
  if (s.mode === "edit") return { ...params, input: s.prompt, instruction: s.instruction };
  return { ...params, prompt: s.prompt };
}

const PATH: Record<PlaygroundMode, string> = { chat: "chat/completions", complete: "completions", insert: "completions", edit: "edits" };

/** The request for the current settings, as code a developer can paste. The endpoint and key name are placeholders. */
export function codeFor(s: PlaygroundState, lang: CodeLanguage): string {
  const url = `https://api.example.com/v1/${PATH[s.mode]}`;
  const b = body(s);
  if (lang === "bash") return `curl ${url} \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer $LLM_API_KEY" \\\n  -d '${JSON.stringify(b, null, 2).replace(/'/g, "'\\''")}'`;
  if (lang === "python") {
    const py = json(b, "    ").replace(/\btrue\b/g, "True").replace(/\bfalse\b/g, "False").replace(/\bnull\b/g, "None");
    return `import os\nimport requests\n\nresponse = requests.post(\n    "${url}",\n    headers={"Authorization": f"Bearer {os.environ['LLM_API_KEY']}"},\n    json=${py},\n)\nprint(response.json())`;
  }
  return `const response = await fetch("${url}", {\n  method: "POST",\n  headers: {\n    "Content-Type": "application/json",\n    Authorization: \`Bearer \${process.env.LLM_API_KEY}\`,\n  },\n  body: JSON.stringify(${json(b, "  ")}),\n});\n\nconsole.log(await response.json());`;
}

/** A link to the preset with the current settings. */
export function shareUrl(presetId: string | null, s: PlaygroundState): string {
  const q = new URLSearchParams({ mode: s.mode, model: s.model, temperature: String(s.temperature), top_p: String(s.topP), max_tokens: String(s.maxTokens) });
  return `https://playground.example.com/p/${presetId ?? "untitled"}?${q}`;
}

/* ── Stand-in: streams a canned answer. Replace with your gateway. ── */

export interface GenerateRequest extends PlaygroundState {
  signal: AbortSignal;
}

const ANSWERS: Record<string, string[]> = {
  "support-reply": [
    "Thanks for waiting, and sorry it has taken this long. Five days is longer than a hold should last, so I have passed your case to our billing team with both invoice numbers attached.\n\nThey work through these within one working day and will reply here. If the second charge is a duplicate, they will refund it and you will see the money back on your card in three to five days.\n\nIs there anything else on the account I can check while you wait?",
    "Five days is too long, you are right. I have sent your case straight to billing with both invoices so you do not have to explain it again.\n\nYou will hear from a person within one working day. If it turns out to be a double charge, they will cancel it and the refund shows up in a few days.",
  ],
  summarize: [
    "The new timeline shows every step of an order and how long each one may take. Exports now include the depot, and you can issue a credit note right from an invoice. Search is about four times faster in large workspaces.",
    "You can now follow each order step by step, with a clear time limit for every step. Exports carry the depot code and credit notes come straight from the invoice page. Searching big workspaces takes well under a second.",
  ],
  "extract-json": ['{\n  "order": "NW-20417",\n  "items": [\n    { "name": "standing desk", "quantity": 12 },\n    { "name": "monitor arm", "quantity": 4 }\n  ],\n  "deliverBy": "2026-12-09"\n}'],
  "product-copy": [
    " folds its cables into a single tray underneath, so the floor stays clear. The top comes in oak or white laminate, both finished to take a decade of coffee cups and elbows. Assembly takes two people and about twenty minutes, and every desk ships with a ten-year frame warranty.",
    " hums so quietly you will forget it moves at all. A tray under the top swallows every cable, the oak surface wears in rather than out, and two people can build it before their coffee gets cold.",
  ],
  "fill-middle": ["Select Invite, type the email addresses of the people you want, separated by commas, and choose their role."],
  "fix-grammar": ["We are going to the market tomorrow and bought three apples for the trip; they were very cheap."],
  chat: ["Here is a first answer. Adjust the system prompt and the temperature to see how the reply changes, then save the settings as a preset when you like the result."],
  complete: [" and that is where the paragraph would continue in your own voice, a sentence or two at a time."],
  insert: ["Here is the missing piece, written to fit what comes before and after it."],
  edit: ["Your text, rewritten to follow the instruction while keeping its meaning."],
};

/** Picks the canned answer for the preset (or the mode); a higher temperature picks the looser variant. */
export function standInAnswer(presetId: string | null, s: PlaygroundState): string {
  const list = (presetId && ANSWERS[presetId]) || ANSWERS[s.mode]!;
  return list[s.temperature > 0.8 && list.length > 1 ? 1 : 0]!;
}

/** Splits text into word-sized chunks that keep their spacing. */
export const chunks = (text: string) => text.match(/\s*\S+/g) ?? [];

const sleep = (ms: number, signal: AbortSignal) => {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const id = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(id);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
};

/** Stand-in for a streaming model call: a short wait for the first token, then word-sized chunks. */
export async function* demoGenerate(req: GenerateRequest & { presetId: string | null }): AsyncGenerator<string> {
  await sleep(450, req.signal);
  for (const c of chunks(standInAnswer(req.presetId, req))) {
    await sleep(28 + (c.length % 5) * 6, req.signal);
    yield c;
  }
}
