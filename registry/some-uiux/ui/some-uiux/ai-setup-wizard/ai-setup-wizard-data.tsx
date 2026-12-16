/** @registry part-of="ai-setup-wizard" */

/*
 * Types, sample content and pure helpers for AI Setup Wizard: a help-desk assistant for an invented bicycle shop,
 * four neutral knowledge sources, three invented models, and a scripted answer for each sample question.
 */

import type { ReactNode } from "react";
import { BookOpen, FolderOpen, Inbox, NotebookText } from "lucide-react";

export interface WizardSource {
  id: string;
  name: string;
  /** One line under the name, such as what the source holds. */
  description: string;
  /** How many items the sync reads, for the running count. */
  total: number;
  /** Plural noun for the items, e.g. "articles". */
  noun: string;
  /** A 20px mark; mono marks should use currentColor. */
  mark?: ReactNode;
}

export interface WizardModel {
  id: string;
  name: string;
  /** One short line, such as what the model is good at. */
  note?: string;
  mark?: ReactNode;
}

export interface WizardOption {
  value: string;
  label: string;
}

export interface WizardGuardrail {
  id: string;
  label: string;
  defaultOn?: boolean;
}

export interface WizardConfig {
  /** Ids of the sources that finished syncing. */
  sources: string[];
  modelId: string;
  tone: string;
  guardrails: Record<string, boolean>;
}

export interface WizardAnswer {
  /** The answer with [1], [2] markers in citation order. */
  text: string;
  citations: { sourceId: string; title: string }[];
}

export const SAMPLE_SOURCES: WizardSource[] = [
  { id: "help", name: "Help center", description: "Public articles", total: 412, noun: "articles", mark: <BookOpen /> },
  { id: "drive", name: "Shared drive", description: "Policies and price lists", total: 1086, noun: "files", mark: <FolderOpen /> },
  { id: "wiki", name: "Team wiki", description: "Internal how-tos", total: 268, noun: "pages", mark: <NotebookText /> },
  { id: "tickets", name: "Solved tickets", description: "The last 12 months", total: 9540, noun: "tickets", mark: <Inbox /> },
];

export const SAMPLE_MODELS: WizardModel[] = [
  { id: "lumen-4-pro", name: "Lumen 4 Pro", note: "Most careful" },
  { id: "kestrel-k2", name: "Kestrel K2", note: "Quick and steady" },
  { id: "lumen-swift-2", name: "Lumen Swift 2", note: "Lowest cost" },
];

export const SAMPLE_TONES: WizardOption[] = [
  { value: "brief", label: "Brief" },
  { value: "friendly", label: "Friendly" },
  { value: "thorough", label: "Thorough" },
];

export const SAMPLE_GUARDRAILS: WizardGuardrail[] = [
  { id: "quote", label: "Quote the article it used", defaultOn: true },
  { id: "flag", label: "Stop and flag when confidence is low" },
  { id: "orders", label: "Leave out order numbers", defaultOn: true },
];

export const SAMPLE_QUESTIONS = ["Can a customer return a used saddle?", "How long is the frame warranty?", "Do we ship spare parts abroad?"];

const SCRIPTED: { match: RegExp; text: string; citations: { sourceId: string; title: string }[] }[] = [
  {
    match: /return|saddle|refund/i,
    text: "Yes, within 30 days of delivery, as long as the shell is undamaged [1]. Offer store credit first; a cash refund needs a team lead's sign-off [2]. Count the 30 days from the delivery scan, not the order date [1].",
    citations: [
      { sourceId: "help", title: "Returns and exchanges" },
      { sourceId: "wiki", title: "Refund approvals" },
    ],
  },
  {
    match: /warrant|frame/i,
    text: "Frames carry a 7 year warranty for the first owner [1]. Paint and wear parts are covered for 1 year [1]. Ask for a photo of the serial number before opening a claim [2].",
    citations: [
      { sourceId: "help", title: "Warranty coverage" },
      { sourceId: "tickets", title: "Claim #20417, cracked dropout" },
    ],
  },
  {
    match: /ship|abroad|parts|international/i,
    text: "Spare parts ship to 31 countries; batteries are the exception and stay domestic [1]. Duties are paid by the customer on arrival [2].",
    citations: [
      { sourceId: "drive", title: "Shipping matrix 2027.pdf" },
      { sourceId: "help", title: "Duties and customs" },
    ],
  },
];

/**
 * The sample's answer for a question, citing only sources that are connected. A question the script does not know
 * gets a short reply pointing at the first connected source.
 */
export function sampleAnswer(question: string, connected: string[], sources: WizardSource[]): WizardAnswer {
  const hit = SCRIPTED.find((s) => s.match.test(question));
  if (hit) {
    const kept = hit.citations.filter((c) => connected.includes(c.sourceId));
    if (kept.length === hit.citations.length) return { text: hit.text, citations: kept };
  }
  const first = sources.find((s) => connected.includes(s.id));
  if (!first) return { text: "There is nothing to answer from yet. Connect a source and ask again.", citations: [] };
  return { text: `I couldn't find a clear answer to that in the connected sources. The closest material is in ${first.name.toLowerCase()} [1], so a person should confirm before replying.`, citations: [{ sourceId: first.id, title: first.description }] };
}

const PACE = [3, 5, 4, 6];

/** Splits text into chunks of 3 to 6 whole words for the stream. Spaces stay with the word before. */
export function chunkWords(text: string): string[] {
  const words = text.match(/\S+\s*/g) ?? [];
  const out: string[] = [];
  for (let i = 0, turn = 0; i < words.length; turn++) {
    const n = PACE[turn % PACE.length]!;
    out.push(words.slice(i, i + n).join(""));
    i += n;
  }
  return out;
}

/** Splits answer text into plain parts and [n] citation numbers. */
export function splitCitations(text: string): (string | number)[] {
  return text.split(/\[(\d{1,2})\]/).map((part, i) => (i % 2 ? Number(part) : part)).filter((p) => p !== "");
}

export const formatCount = (n: number) => n.toLocaleString("en-US");
