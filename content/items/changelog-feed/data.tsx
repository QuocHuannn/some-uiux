import type { ChangelogEntry } from "@/components/ui/some-uiux/blocks/content/changelog-feed";

export const ENTRIES: ChangelogEntry[] = [
  {
    id: "plans-approve",
    version: "2.1.0",
    date: "2026-11-05",
    title: "Plans you can approve before a run",
    tags: ["new", "improved"],
    summary: "Agents show their plan first. Approve it, edit it, or stop it.",
    media: { alt: "A plan with checked steps", hue: 316 },
    blocks: [{ type: "ul", items: ["A new plan view checks steps off as they finish.", "Replaced steps are struck through, so the history stays readable.", "Approvals now show which step is waiting."] }],
    links: [
      { label: "Read the post", href: "#post" },
      { label: "Docs", href: "#docs" },
    ],
  },
  { id: "faster-traces", version: "2.0.3", date: "2026-10-30", title: "Faster trace loading", tags: ["improved"], summary: "Traces with thousands of spans open in under a second." },
  { id: "handoff-reload", version: "2.0.2", date: "2026-10-24", title: "Hand-off items no longer vanish on reload", tags: ["fixed"], summary: "Notes passed between agents are kept when you reload the page." },
  {
    id: "event-shape",
    version: "2.0.0",
    date: "2026-10-14",
    title: "Run events have a new shape",
    tags: ["breaking", "new"],
    summary: "One event stream for every view. Old webhooks keep working until January 31, 2027.",
    blocks: [
      {
        type: "p",
        text: (
          <>
            Rename <code>call.start</code> to <code>span.start</code> and <code>call.end</code> to <code>span.end</code>:
          </>
        ),
      },
      { type: "code", lang: "json", code: `{ "type": "span.start", "id": "s1", "from": "planner", "to": "search" }` },
    ],
    links: [{ label: "Migration guide", href: "#migrate" }],
  },
];
