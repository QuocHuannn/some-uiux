import type { ReleasePathEntry } from "@/components/ui/some-uiux/blocks/marketing/release-path";
import { Button } from "@/components/ui/some-uiux/button";

/** A fictional workflow platform's year, oldest first. */
export const RELEASES: ReleasePathEntry[] = [
  {
    id: "2.3",
    version: "2.3",
    date: "2026-05-28",
    title: "Webhooks with retries",
    tags: ["new"],
    summary: "Every event is signed and retried for a day with backoff, so an endpoint that is down loses nothing.",
    artifact: {
      kind: "diff",
      file: "webhooks.config.ts",
      lines: [
        { t: " ", text: "export const orders = webhook({" },
        { t: " ", text: '  url: "https://hooks.example.com/orders",' },
        { t: "-", text: "  retries: 0," },
        { t: "+", text: '  retries: { max: 12, backoff: "exponential", for: "24h" },' },
        { t: "+", text: '  sign: "hmac-sha256",' },
        { t: " ", text: "});" },
      ],
    },
  },
  {
    id: "2.4",
    version: "2.4",
    date: "2026-07-09",
    title: "Run replays",
    tags: ["new"],
    summary: "Step back through a finished run: each call, what it was given, what it returned and how long it took.",
    artifact: {
      kind: "ui",
      caption: "A replayed step, with its input and its output.",
      node: (
        <div className="w-full max-w-sm rounded-xl border border-border bg-card p-4 text-left text-sm shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-foreground">query_warehouse</span>
            <span className="font-mono text-xs text-muted-foreground">7.4s</span>
          </div>
          <p className="mt-1 text-muted-foreground">Checkout drop-off by step, Mon to Wed</p>
          <pre className="mt-3 overflow-x-auto rounded-md bg-muted px-3 py-2 font-mono text-[12px] leading-5 text-foreground">{`{ "address": "-31%", "cart": "-1%" }`}</pre>
        </div>
      ),
    },
  },
  {
    id: "2.5",
    version: "2.5",
    date: "2026-08-20",
    title: "Budgets per agent",
    tags: ["new"],
    summary: "A monthly cap for every agent. The owner hears about it at 80%; at 100% the agent pauses.",
    artifact: {
      kind: "diff",
      file: "agents/support.ts",
      lines: [
        { t: " ", text: 'export const support = agent("support", {' },
        { t: " ", text: '  model: "fast",' },
        { t: "+", text: "  budget: { monthly: 400, warnAt: 0.8, pauseAt: 1 }," },
        { t: " ", text: "});" },
      ],
    },
  },
  {
    id: "2.6",
    version: "2.6",
    date: "2026-10-01",
    title: "Cold starts under half a second",
    tags: ["improved"],
    summary: "The same workers with a smaller boot image and two kept warm.",
    artifact: { kind: "number", label: "Median cold start", before: 1900, after: 420, format: (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${Math.round(n)} ms`), note: "Measured over 1.2 million starts in the week after the release." },
  },
  {
    id: "2.7",
    version: "2.7",
    date: "2026-11-18",
    title: "Approvals on any device",
    tags: ["new", "improved"],
    summary: "Approve or deny a paused run from a phone, with the command and its cost in front of you.",
    artifact: {
      kind: "ui",
      caption: "The request as it reaches a phone.",
      node: (
        <div className="w-full max-w-xs rounded-2xl border border-border bg-card p-4 text-left text-sm shadow-sm">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Release agent wants to</span>
            <span>1m ago</span>
          </div>
          <p className="mt-2 font-medium text-foreground">Deploy 2.7.0 to production</p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">$ deploy web --tag 2.7.0</p>
          <p className="mt-1 text-xs text-muted-foreground">3 services, est. cost $0.42</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="secondary" size="sm">Deny</Button>
            <Button size="sm">Approve</Button>
          </div>
        </div>
      ),
    },
  },
];

export const TEAMS = [1240, 2310, 3580, 4920, 6480];
