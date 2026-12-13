import Link from "next/link";
import { FaqSection, type FaqItem } from "@/components/ui/some-uiux/blocks/marketing/faq-section";
import { ISSUES_URL, REPO_URL } from "@/lib/site";
import type { Counts } from "../data";
import { Section, TEXT_LINK } from "../section";
import { Atmosphere } from "./atmosphere";

/** The questions people ask before they install. Counts come from the content index. */
export function FaqBlock({ counts }: { counts: Counts }) {
  const faq: FaqItem[] = [
    {
      id: "licence",
      question: "What licence is it under?",
      answer: (
        <>
          MIT, every item. Use them in any project, commercial ones included. The source is on{" "}
          <a href={REPO_URL} className={TEXT_LINK}>
            GitHub
          </a>
          , with the licences of the open-source work it builds on in its third-party notices.
        </>
      ),
    },
    {
      id: "stack",
      question: "What does my project need?",
      answer: (
        <>
          React 19 and Tailwind CSS v4 with shadcn/ui set up (a <code className="font-mono text-[13px]">components.json</code> in the project). Items read the shadcn/ui theme tokens, so your colours and
          dark mode carry over. Start with{" "}
          <Link href="/docs/installation" className={TEXT_LINK}>
            Installation
          </Link>
          .
        </>
      ),
    },
    {
      id: "adapters",
      question: "Does it work with my agent SDK?",
      answer: (
        <>
          Every agent view reads one run store, fed with run events: actors, calls, tasks and approvals, so any stream can drive them. The kit has{" "}
          <Link href="/docs/adapters" className={TEXT_LINK}>
            adapters
          </Link>{" "}
          for the Claude Agent SDK, the Vercel AI SDK and the OpenAI Agents SDK.
        </>
      ),
    },
    {
      id: "cost",
      question: "Does any of it cost money?",
      answer: (
        <>
          No. All {counts.total} items are free and open source, with nothing held back. If the kit saves you time, you can{" "}
          <Link href="/sponsor" className={TEXT_LINK}>
            sponsor it
          </Link>
          , and bugs or requests go to{" "}
          <a href={ISSUES_URL} className={TEXT_LINK}>
            GitHub issues
          </a>
          .
        </>
      ),
    },
    {
      id: "updates",
      question: "How do updates work?",
      answer: (
        <>
          The code is in your repo, so nothing changes under you. To take a newer version of an item, run its add command again with <code className="font-mono text-[13px]">--overwrite</code>.{" "}
          <Link href="/docs/whats-new" className={TEXT_LINK}>
            What’s new
          </Link>{" "}
          lists every release.
        </>
      ),
    },
    {
      id: "ai-assistants",
      question: "Can a coding agent install it?",
      answer: (
        <>
          Yes. Every item is a registry JSON file the shadcn CLI reads, so an agent runs the same command you would. See{" "}
          <Link href="/docs/ai-and-mcp" className={TEXT_LINK}>
            AI and MCP
          </Link>
          .
        </>
      ),
    },
  ];
  return (
    // FaqSection brings its own vertical padding: the Section only adds the air around it.
    <Section id="faq" className="isolate py-0! sm:py-0!">
      <Atmosphere tone="mesh" side="start" seam={false} />
      <FaqSection
        items={faq}
        eyebrow="FAQ"
        title="Questions, answered"
        layout="split"
        search={false}
        categories={[]}
        idPrefix="faq-"
        contact={{ title: "Still deciding?", text: "The introduction shows how the pieces fit together.", action: { label: "Read the introduction", href: "/docs/introduction" } }}
        // The contact card stacks its button under the text: the split layout's column is too narrow for a row.
        className="pt-8 pb-16 sm:pt-12 sm:pb-24 sm:[&_div.rounded-2xl.border.bg-card]:flex-col sm:[&_div.rounded-2xl.border.bg-card]:items-start [&_div.rounded-2xl.border.bg-card]:bg-card/80"
      />
    </Section>
  );
}
