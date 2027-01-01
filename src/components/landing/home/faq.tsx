import type { ReactNode } from "react";
import { NextLink as Link } from "@/components/docs/next-link";
import { ISSUES_URL, REPO_URL } from "@/lib/site";
import type { Counts, HomeSite } from "../data";

/** The questions people ask before they install. Counts come from the content index. Each keeps its old address, #faq-<id>. */
const questions = (counts: Counts, sites: HomeSite[]): { id: string; question: string; answer: ReactNode }[] => [
  {
    id: "stack",
    question: "What does my project need?",
    answer: (
      <>
        React 19 and Tailwind CSS v4 with shadcn/ui set up (a <code>components.json</code> in the project). Items read the shadcn/ui theme tokens, so your colours and dark mode carry over. Start with <Link href="/docs/installation">Installation</Link>.
      </>
    ),
  },
  {
    id: "build",
    question: "What can I build with it?",
    answer: (
      <>
        Any React site on shadcn/ui. There are {counts.components} components, {counts.blocks} blocks and {counts.templates} templates, and the templates include{" "}
        {sites.map((s, i) => (
          <span key={s.slug}>
            {i > 0 && (i === sites.length - 1 ? " and " : ", ")}
            <Link href={`/docs/${s.slug}`}>{s.phrase}</Link>
          </span>
        ))}
        . AI is where it goes deepest: {counts.ai} blocks for chat, agents, tool calls, reviews, voice and evals.
      </>
    ),
  },
  {
    id: "ai-assistants",
    question: "Can a coding agent install it?",
    answer: (
      <>
        Yes, that is what it is made for. Every item is a registry file the shadcn CLI reads, so an agent runs the same command you would. Every docs page is also Markdown, listed in <a href="/llms.txt">llms.txt</a>, and the{" "}
        <Link href="/docs/skills">agent skills</Link> teach Claude Code, Codex and other agents how to build with the kit. See <Link href="/docs/ai-and-mcp">AI and MCP</Link>.
      </>
    ),
  },
  {
    id: "cost",
    question: "Does any of it cost money?",
    answer: (
      <>
        No. All {counts.total.toLocaleString("en")} items are free and open source, and there is no paid tier. Viewing or copying code on this site asks for a free sign-in; the install command and the GitHub repository never do. If the kit saves you time, you can{" "}
        <Link href="/sponsor">sponsor it</Link>, and bugs or requests go to <a href={ISSUES_URL}>GitHub issues</a>.
      </>
    ),
  },
  {
    id: "licence",
    question: "What licence is it under?",
    answer: (
      <>
        MIT, every item. Use them in any project, commercial ones included. The source is on <a href={REPO_URL}>GitHub</a>, with the licences of the open-source work it builds on in its third-party notices.
      </>
    ),
  },
  {
    id: "updates",
    question: "How do updates work?",
    answer: (
      <>
        The code is in your repo, so nothing changes under you. To take a newer version of an item, run its add command again with <code>--overwrite</code>. <Link href="/docs/whats-new">What’s new</Link> lists every release.
      </>
    ),
  },
  {
    id: "adapters",
    question: "Does it work with my agent SDK?",
    answer: (
      <>
        Every agent view reads one run store, fed with run events: actors, calls, tasks and approvals, so any stream can drive them. You map your SDK’s events in a short function you own; the <Link href="/docs/adapters">adapter guides</Link> show one for
        the Claude Agent SDK, the Vercel AI SDK and the OpenAI Agents SDK.
      </>
    ),
  },
];

/** Plain <details>: no script, found by the browser's own search. The first is open. */
export function Faq({ counts, sites }: { counts: Counts; sites: HomeSite[] }) {
  return (
    <div className="home-faq">
      {questions(counts, sites).map((q, i) => (
        <details key={q.id} id={`faq-${q.id}`} open={i === 0}>
          <summary>
            {q.question}
            <svg viewBox="0 0 24 24" aria-hidden="true" className="site-ic">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </summary>
          <p>{q.answer}</p>
        </details>
      ))}
    </div>
  );
}
