import type { BlogPostSummary } from "@/components/ui/some-uiux/blocks/content/blog-grid";

const maya = { name: "Maya Chen" };
const theo = { name: "Theo Park" };
const lin = { name: "Lin Okafor" };

export const POSTS: BlogPostSummary[] = [
  { id: "live-agent-work", title: "Showing agent work while it happens", excerpt: "Why we stopped hiding the run behind a spinner, and what we show instead: who is working, on what, and what it costs.", tags: ["Agents", "Design"], author: maya, date: "2026-11-04", minutes: 7, cover: { hue: 232 } },
  { id: "approvals", title: "Approvals that people actually read", excerpt: "Three rules for approval prompts: show the change, say what happens next, and make No as easy as Yes.", tags: ["Design"], author: theo, date: "2026-10-28", minutes: 5, cover: { hue: 168 } },
  { id: "streaming-tool-calls", title: "Streaming tool calls into a trace", excerpt: "Turning a stream of SDK events into spans you can read: start, end, and what went in and out.", tags: ["Engineering", "Agents"], author: lin, date: "2026-10-21", minutes: 9, cover: { hue: 28 } },
  { id: "relaybox-2", title: "Relaybox 2.0: plans you can approve", excerpt: "Agents now show their plan before they start, and you can approve, edit or stop it.", tags: ["Release"], author: maya, date: "2026-10-14", minutes: 3, cover: { hue: 280 } },
  { id: "testing-live-views", title: "How we test live views", excerpt: "Scripted runs, fake clocks and a replay button: testing UI that changes every second.", tags: ["Engineering"], author: lin, date: "2026-10-07", minutes: 8, cover: { hue: 200 } },
  { id: "cost-budgets", title: "Budgets for long-running agents", excerpt: "A run that can spend money needs a ceiling you can see, raise and explain to finance.", tags: ["Agents"], author: theo, date: "2026-09-30", minutes: 6, cover: { hue: 67 } },
  { id: "calm-timelines", title: "A calmer run timeline", excerpt: "Fewer colours, one moving thing at a time, and why the timeline no longer bounces.", tags: ["Design"], author: maya, date: "2026-09-23", minutes: 4, cover: { hue: 71 } },
  { id: "relaybox-1-9", title: "Relaybox 1.9: shared workspaces", excerpt: "Invite your team, share runs and keep secrets per workspace.", tags: ["Release"], author: lin, date: "2026-09-16", minutes: 2, cover: { hue: 83 } },
];
