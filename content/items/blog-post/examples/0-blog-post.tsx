"use client";

import { BlogPost } from "@/components/ui/some-uiux/blocks/content/blog-post";
import type { BlogPostSummary } from "@/components/ui/some-uiux/blocks/content/blog-grid";
import type { ProseBlock } from "@/components/ui/some-uiux/blocks/content/prose";

export const title = "Blog Post";
export const flush = true;

const HUE = 232;

const BLOCKS: ProseBlock[] = [
  { type: "p", text: "For a long time our product showed one thing while an agent worked: a spinner. People waited, then got an answer they could not check. This post is about what we show now, and why." },
  { type: "h2", text: "What people want to know" },
  { type: "p", text: "We asked thirty teams what they look for while a run is going. The answers were close to the same list:" },
  {
    type: "ul",
    items: ["Who is working right now, and on what.", "What it has touched: files, tools, other agents.", "What it will do next, and whether it needs me.", "What it has cost so far."],
  },
  { type: "callout", tone: "tip", title: "Start small", text: "You don't need every view. A plan and one approval prompt already answer most of the questions above." },
  { type: "h2", text: "Show the plan first" },
  { type: "p", text: "The biggest change was showing the plan before the run starts. People approve it, edit it, or stop it. Once it runs, steps are checked off as they finish." },
  { type: "h3", text: "When the plan changes" },
  { type: "p", text: "Agents change their plans. We strike through the step that was replaced and add the new one where it goes, so the history stays readable." },
  { type: "image", alt: "A plan with one replaced step", caption: "A plan mid-run: the third step was replaced by a better one.", hue: HUE },
  { type: "h2", text: "Events, not snapshots" },
  { type: "p", text: "Every view reads the same stream of events. Here is one of them, as it arrives:" },
  {
    type: "code",
    file: "event.json",
    lang: "json",
    code: `{\n  "type": "task.end",\n  "id": "patch-cart",\n  "outcome": "success",\n  "summary": "checkout.spec.ts: await cart.ready"\n}`,
  },
  { type: "quote", text: "Once we could see the plan, we stopped babysitting the run and started reviewing it.", cite: "Priya Raman, engineering lead at Fernway (a fictional customer)" },
  { type: "h2", text: "What it costs" },
  {
    type: "table",
    head: ["View", "Answers", "Effort"],
    rows: [
      ["Plan", "What will it do?", "Low"],
      ["Approval prompt", "Does it need me?", "Low"],
      ["Trace", "What did it do, exactly?", "Medium"],
    ],
  },
  { type: "p", text: "Start with the plan and the approval prompt. Add the trace when people start asking why." },
];

const RELATED: BlogPostSummary[] = [
  { id: "approvals", title: "Approvals that people actually read", excerpt: "Three rules for approval prompts: show the change, say what happens next, and make No as easy as Yes.", tags: ["Design"], author: { name: "Theo Park" }, date: "2026-10-28", minutes: 5, cover: { hue: 168 } },
  { id: "streaming-tool-calls", title: "Streaming tool calls into a trace", excerpt: "Turning a stream of SDK events into spans you can read: start, end, and what went in and out.", tags: ["Engineering", "Agents"], author: { name: "Lin Okafor" }, date: "2026-10-21", minutes: 9, cover: { hue: 28 } },
  { id: "relaybox-2", title: "Relaybox 2.0: plans you can approve", excerpt: "Agents now show their plan before they start, and you can approve, edit or stop it.", tags: ["Release"], author: { name: "Maya Chen" }, date: "2026-10-14", minutes: 3, cover: { hue: 280 } },
];

export default function BlogPostExample() {
  return (
    <div className="px-8 pt-0 pb-10">
      <BlogPost
        title="Showing agent work while it happens"
        lead="Why we stopped hiding the run behind a spinner, and what we show instead."
        author={{ name: "Maya Chen", role: "Product engineer" }}
        date="2026-11-04"
        minutes={7}
        tags={["Agents", "Design"]}
        cover={{ hue: HUE }}
        blocks={BLOCKS}
        url="https://relaybox.example/blog/showing-agent-work"
        back={{ title: "Blog", onClick: () => {} }}
        prev={{ title: "Approvals that people actually read", onClick: () => {} }}
        next={{ title: "Relaybox 2.1 is out", onClick: () => {} }}
        related={RELATED}
        onSelectRelated={() => {}}
      />
    </div>
  );
}
