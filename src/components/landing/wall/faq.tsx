import { NextLink as Link } from "@/components/docs/next-link";
import { FaqSection, type FaqItem } from "@/components/ui/some-uiux/blocks/marketing/faq-section";
import { ISSUES_URL, REPO_URL } from "@/lib/site";
import type { Counts, SiteType } from "../data";
import { Section, TEXT_LINK } from "../section";
import { Atmosphere } from "./atmosphere";

/** The questions people ask before they install. Counts come from the content index. */
export function FaqBlock({ counts, sites }: { counts: Counts; sites: SiteType[] }) {
  const faq: FaqItem[] = [
    {
      id: "build",
      question: "What can I build with it?",
      answer: (
        <>
          Any React site on shadcn/ui. There are {counts.components} components, {counts.blocks} blocks and {counts.templates} templates
          {sites.length > 0 && (
            <>
              , and the templates include{" "}
              {sites.map((s, i) => (
                <span key={s.slug}>
                  {i > 0 && (i === sites.length - 1 ? " and " : ", ")}
                  <Link href={`/docs/${s.slug}`} className={TEXT_LINK}>
                    {s.phrase}
                  </Link>
                </span>
              ))}
            </>
          )}
          . AI is where it goes deepest: {counts.ai} blocks for chat, agents, tool calls, reviews, voice and evals.
        </>
      ),
    },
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
          Every agent view reads one run store, fed with run events: actors, calls, tasks and approvals, so any stream can drive them. You map your SDK’s events in a short function you own; the{" "}
          <Link href="/docs/adapters" className={TEXT_LINK}>
            adapter guides
          </Link>{" "}
          show one for the Claude Agent SDK, the Vercel AI SDK and the OpenAI Agents SDK.
        </>
      ),
    },
    {
      id: "cost",
      question: "Does any of it cost money?",
      answer: (
        <>
          No. All {counts.total} items are free and open source, and there is no paid tier. Viewing or copying code on this site asks for a
          free sign-in; the install command and the GitHub repository never do. If the kit saves you time, you can{" "}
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
          Yes, that is what it is made for. Every item is a registry file the shadcn CLI reads, so an agent runs the same command you would. Every docs page is also Markdown, listed in{" "}
          <a href="/llms.txt" className={TEXT_LINK}>
            llms.txt
          </a>
          , and the{" "}
          <Link href="/docs/skills" className={TEXT_LINK}>
            agent skills
          </Link>{" "}
          teach Claude Code, Codex and other agents how to build with the kit. See{" "}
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
        title="Questions, answered"
        layout="split"
        search={false}
        categories={[]}
        idPrefix="faq-"
        contact={{ title: "Still deciding?", text: "The introduction shows how the pieces fit together.", action: { label: "Read the introduction", href: "/docs/introduction" } }}
        // The contact card stacks its button under the text: the split layout's column is too narrow for a row.
        className="pt-8 pb-16 sm:pt-12 sm:pb-24 sm:[&_div.rounded-2xl.border.bg-card]:flex-col sm:[&_div.rounded-2xl.border.bg-card]:items-start [&_div.rounded-2xl.border.bg-card]:bg-card/80 pointer-coarse:[&_div.rounded-2xl.border.bg-card_a]:min-h-11"
      />
    </Section>
  );
}
