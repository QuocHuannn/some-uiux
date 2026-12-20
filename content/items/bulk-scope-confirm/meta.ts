import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "bulk-scope-confirm",
  title: "Bulk Scope Confirm",
  description:
    "Says exactly what a bulk action will touch before it runs. It opens on the smaller scope (this page), reads the scope back as one sentence with the risky subsets named (“including 71 assigned to someone else”), rolls the count when you switch to everything matching, shows a breakdown and the first few items, and labels Confirm with the verb and the exact number. If more items start matching while it is open, Confirm locks until the new count is accepted.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: [
    "“Select all” in tables and inboxes, where all may mean 25 rows or 1,251",
    "Bulk archive, close, delete, reassign or export",
    "Agent-proposed bulk actions a person approves",
  ],
  examples: [
    { title: "Bulk Scope Confirm", controls: ["Outcome", "Succeeds Fails", "Inbox", "7 new tickets match"], registry: ["bulk-scope-confirm"] },
    { title: "Delete files", controls: ["Selected", "Three files Nothing"], registry: ["bulk-scope-confirm"] },
  ],
  registry: ["bulk-scope-confirm"],
  props: [
    {
      rows: [
        { name: "action / noun", type: "string / [string, string]", default: "required / [\"item\", \"items\"]", description: "The verb (Archive, Close, Delete) and the singular and plural noun." },
        { name: "page / all", type: "ScopeDetails", default: "required", description: "{ count, sample, breakdown? } for what is selected on this page and for everything matching. Breakdown rows are phrased to follow a number; `risky` ones are named in the sentence." },
        { name: "scope / defaultScope / onScopeChange", type: "\"page\" | \"all\"", default: "\"page\"", description: "Controlled or uncontrolled scope; it starts on the smaller one." },
        { name: "onConfirm", type: "(scope, count) => unknown", default: "required", description: "Runs with the confirmed scope and the count shown on Confirm; send the count to your server so it can refuse when the set no longer matches. A promise shows progress; a rejection shows errorText and keeps the panel." },
        { name: "onCancel", type: "() => void", description: "Shows Cancel." },
        { name: "tone", type: "\"danger\" | \"neutral\"", default: "\"danger\"", description: "Red Confirm for destructive verbs, the primary button otherwise." },
        { name: "title", type: "ReactNode", description: "A small heading above the scope switch." },
        { name: "driftText / lockedText / emptyText / errorText", type: "function / string", description: "The drift notice (`(from, to, grew)`: it says whether the match grew or shrank), the explanation when the locked Confirm is pressed, the empty scope and the failure." },
        { name: "pageLabel / allLabel / cancelLabel / pendingLabel / acknowledgeLabel", type: "string", description: "The remaining strings." },
        { name: "announce / locale", type: "boolean / string", default: "true / \"en-US\"", description: "Polite announcement of the sentence on scope change; the locale for numbers (fixed by default so server and browser render the same digits)." },
        { name: "describeScope", type: "(action, details, noun, locale?) => string", description: "The sentence on its own, e.g. for an agent's plan or a log line." },
      ],
    },
  ],
  handles: [
    "Starts on This page, so the larger scope is always a deliberate switch.",
    "Names risky subsets in the sentence itself and marks them in amber in the breakdown, with a share bar per subset.",
    "Rolls the count like an odometer when the scope changes; screen readers get the plain sentence.",
    "When the “all” count changes while open, Confirm locks. Pressing it shakes the notice, says why and moves focus to Use new count; accepting hands focus back to Confirm.",
    "Confirm stays focusable while locked (aria-disabled) and while working (the kit Button's loading state).",
    "An empty scope says so and keeps Confirm locked; a failure keeps everything as it was with the reason.",
  ],
  states: [
    { state: "Scope change", moves: "The thumb glides; changed digits roll; breakdown bars resize", timing: "glide spring; 280ms" },
    { state: "Locked Confirm pressed", moves: "The drift notice shakes once", timing: "320ms" },
    { state: "Working", moves: "Confirm shows a spinner and a sweeping band", timing: "until onConfirm settles" },
    { state: "Reduced motion", moves: "Digits, bars and thumb change at once; no shake", timing: "0ms" },
  ],
  worksWith: [
    { slug: "action-bar", title: "Action Bar", note: "The bulk actions for a selection; open this panel from its destructive actions." },
    { slug: "data-grid", title: "Data Grid", note: "Its selection gives the page count and the filter gives the matching count." },
    { slug: "two-step-button", title: "Two-Step Button", note: "For single rows, where the scope is never in doubt." },
  ],
  notes: [],
  whenToUse: [
    "Any bulk action where the selection could be bigger than what the person sees.",
  ],
  whenNotToUse: [
    "One item: use [Confirm Popover](/docs/confirm-popover) or [Two-Step Button](/docs/two-step-button).",
    "Removals that can be undone in place: use [Undo Toast](/docs/undo-toast).",
  ],
};

export default meta;
