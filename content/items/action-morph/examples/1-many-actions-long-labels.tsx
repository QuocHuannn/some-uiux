"use client";

import { useState, type ReactNode } from "react";
import { ActionMorph, type ActionMorphAction, type ActionMorphSubmission } from "@/components/ui/some-uiux/action-morph/action-morph";

export const title = "Many actions and long labels";
export const flush = true;

const glyph = (d: ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const ACTIONS: ActionMorphAction[] = [
  {
    id: "template",
    label: "Prompt template from the selected conversation turns",
    description: "Turns the highlighted turns into a reusable template with variables for names and order numbers",
    icon: glyph(<path d="M5.5 4.25 2.75 8l2.75 3.75M10.5 4.25 13.25 8l-2.75 3.75" />),
    shortcut: "p",
    composer: {
      title: "New prompt template from the selected conversation turns",
      placeholder: "Template name",
      submitLabel: "Create template",
      successLabel: "Template created",
      emptyHint: "Give the template a name so your team can find it in the library later",
    },
  },
  {
    id: "note",
    label: "Note",
    description: "Pinned to this conversation",
    icon: glyph(
      <>
        <path d="M4.25 2.75h5l2.5 2.5v8a.75.75 0 0 1-.75.75H4.25a.75.75 0 0 1-.75-.75V3.5a.75.75 0 0 1 .75-.75Z" />
        <path d="M6 8.25h4M6 10.75h2.5" />
      </>,
    ),
    shortcut: "n",
    composer: { title: "New note", placeholder: "What should the next reviewer know?", multiline: true, choices: { label: "Visible to", options: ["Only me", "Team", "Workspace"], defaultValue: "Team" }, submitLabel: "Pin note", successLabel: "Note pinned" },
  },
  {
    id: "eval",
    label: "Eval run",
    description: "Score the bot on a test set",
    icon: glyph(
      <>
        <path d="M2.75 11.25a5.25 5.25 0 1 1 10.5 0" />
        <path d="m8 11.25 2.25-3M2.75 13.25h10.5" />
      </>,
    ),
    shortcut: "e",
    composer: { title: "New eval run", placeholder: "Run name", choices: { label: "Test set", options: ["Smoke", "Regression", "Full", "Nightly"] }, submitLabel: "Start run", successLabel: "Eval run queued" },
  },
  {
    id: "example",
    label: "Golden example",
    description: "Add this answer to the reference dataset",
    icon: glyph(<path d="M8 2.5 9.6 6l3.65.4-2.72 2.48.77 3.62L8 10.68 4.7 12.5l.77-3.62L2.75 6.4 6.4 6Z" />),
    shortcut: "g",
    composer: { title: "New golden example", placeholder: "The answer the bot should have given", multiline: true, submitLabel: "Add example", successLabel: "Example added" },
  },
  {
    id: "issue",
    label: "Report a wrong answer",
    description: "Sends the turn and its sources to the model team",
    icon: glyph(
      <>
        <circle cx="8" cy="8" r="5.75" />
        <path d="M8 5.25v3M8 10.75h.01" />
      </>,
    ),
    shortcut: "r",
    composer: { title: "Report a wrong answer", placeholder: "What was wrong?", multiline: true, choices: { label: "Severity", options: ["Low", "Medium", "High", "Critical"], defaultValue: "Medium" }, submitLabel: "Send report", successLabel: "Report sent" },
  },
  {
    id: "tag",
    label: "Tag",
    icon: glyph(
      <>
        <path d="M2.75 3.5v4.1l5.65 5.65a.75.75 0 0 0 1.06 0l3.79-3.79a.75.75 0 0 0 0-1.06L7.6 2.75H3.5a.75.75 0 0 0-.75.75Z" />
        <path d="M5.5 5.5h.01" />
      </>,
    ),
    shortcut: "t",
    composer: { title: "New tag", placeholder: "billing-edge-case", submitLabel: "Add tag", successLabel: "Tag added" },
  },
  {
    id: "follow",
    label: "Follow-up",
    description: "Remind me to check this again",
    icon: glyph(
      <>
        <circle cx="8" cy="8" r="5.75" />
        <path d="M8 5v3l2 1.25" />
      </>,
    ),
    shortcut: "f",
    composer: { title: "New follow-up", placeholder: "Check whether the fix held", choices: { label: "When", options: ["Today", "Tomorrow", "Next week"] }, submitLabel: "Set reminder", successLabel: "Reminder set" },
  },
  {
    id: "review",
    label: "Flag for human review",
    description: "No shortcut on this one",
    icon: glyph(<path d="M3.75 13.25V2.75h7.5l-1.5 2.75 1.5 2.75h-7.5" />),
    composer: { title: "Flag for human review", placeholder: "Why should a person look at this?", submitLabel: "Flag", successLabel: "Flagged for review" },
  },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ManyActionsExample() {
  const [last, setLast] = useState<string | null>(null);
  const onSubmit = async ({ action, text, choice }: ActionMorphSubmission) => {
    await wait(900);
    const a = ACTIONS.find((x) => x.id === action);
    setLast(`${a?.composer.successLabel ?? "Saved"}: “${text}”${choice ? ` (${choice})` : ""}`);
  };

  return (
    <div className="flex min-h-[520px] w-full items-center justify-center px-3 py-6 sm:px-6">
      <div className="relative flex min-h-[468px] w-full max-w-[520px] flex-col rounded-[14px] bg-card shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="border-b border-border px-4 py-3">
          <p className="truncate text-[14px] font-medium">Conversation #8812</p>
          <p className="truncate text-[12px] text-muted-foreground">Refund request, resolved by the bot in 3 turns</p>
        </div>
        <div className="space-y-3 px-4 py-4 text-[13.5px] leading-relaxed text-foreground/85">
          <p>Customer: I was charged twice for the annual plan this morning.</p>
          <p>Bot: I can see two charges of $96.00. The second one is a duplicate and I&apos;ve refunded it; it reaches your card in 3 to 5 business days.</p>
          <p>Customer: Perfect, thanks for the quick fix.</p>
        </div>
        <p className="mt-auto truncate px-4 pb-24 text-[12px] leading-[18px] text-muted-foreground tabular-nums sm:pb-[35px] sm:ps-24">{last ?? "Rated 5 of 5 by the customer · 1m 12s"}</p>
        <div className="absolute start-4 bottom-4">
          <ActionMorph actions={ACTIONS} label="Add to conversation" corner="start" onSubmit={onSubmit} />
        </div>
      </div>
    </div>
  );
}
