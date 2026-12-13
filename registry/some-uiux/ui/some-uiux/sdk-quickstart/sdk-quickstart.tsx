"use client";
/**
 * Original some-uiux design.
 *
 * SdkQuickstart: the developer section of a landing page. Three numbered steps (install with a package manager switch,
 * a short snippet in language tabs, and "Run it" with the output printing line by line), beside a card that hands the
 * whole setup to a coding agent as a prompt to copy (OpenInAi). Built from CodeBlock, Tabs and OpenInAi.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { ActionButton, ArrowLink, SectionHeading } from "../blocks/marketing/section-heading";
import type { MarketingAction } from "../blocks/marketing/marketing-utils";
import { OpenInAi, type OpenInProvider } from "../blocks/site/open-in-ai";
import { Button } from "../button";
import { CodeBlock } from "../code-block/code-block";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs";

export interface QuickstartCommand {
  /** "npm", "pnpm", "pip". */
  label: string;
  command: string;
}

export interface QuickstartSnippet {
  /** "TypeScript", "Python", "cURL". */
  label: string;
  /** For the colours: "ts", "python", "bash". */
  language: string;
  code: string;
  filename?: string;
  /** What running it prints. Falls back to the section's `output`. */
  output?: string;
}

export interface SdkQuickstartProps {
  eyebrow?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  /** One per package manager. One entry shows no tabs. */
  install: QuickstartCommand[];
  /** One per language. One entry shows no tabs. */
  snippets: QuickstartSnippet[];
  /** What running the snippet prints, when a snippet has no output of its own. Leave out both to drop the Run step. */
  output?: string;
  /** The setup prompt for a coding agent. Leave out to drop the card. */
  agentPrompt?: string;
  /** Apps the prompt can open in (see OpenInAi). Default none: Copy prompt only. */
  agentProviders?: OpenInProvider[];
  /** Title of the agent card. Default "Or let your coding agent set it up". */
  agentTitle?: ReactNode;
  agentLead?: ReactNode;
  /** Step titles. Default "Install the SDK", "Make your first call", "Run it". */
  stepTitles?: [ReactNode, ReactNode, ReactNode];
  /** "Read the docs" under the agent card. */
  action?: MarketingAction;
  /** A quieter link beside it, e.g. "API reference". */
  secondaryAction?: MarketingAction;
  /** Milliseconds between output lines. Default 90. Reduced motion prints everything at once. */
  lineDelay?: number;
  className?: string;
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Step({ n, title, children, last }: { n: number; title: ReactNode; children: ReactNode; last?: boolean }) {
  return (
    <li className="relative grid grid-cols-[28px_minmax(0,1fr)] gap-x-4 pb-8 last:pb-0">
      <span aria-hidden="true" className="relative flex justify-center">
        <span className="z-[1] grid size-7 place-items-center rounded-full border bg-background text-[13px] font-semibold tabular-nums shadow-xs">{n}</span>
        {!last && <span className="absolute top-8 -bottom-7 w-px bg-border" />}
      </span>
      <div className="flex min-w-0 flex-col gap-3">
        <h3 className="flex min-h-7 items-center text-[16px] leading-6 font-semibold">
          <span className="sr-only">Step {n}: </span>
          {title}
        </h3>
        {children}
      </div>
    </li>
  );
}

/** A developer section: install, a snippet in language tabs, run output, and a setup prompt for a coding agent. */
export function SdkQuickstart({
  eyebrow,
  title,
  lead,
  install,
  snippets,
  output,
  agentPrompt,
  agentProviders,
  agentTitle = "Or let your coding agent set it up",
  agentLead = "Paste this into your agent. It installs the SDK, adds the key to your environment and makes a first call.",
  stepTitles = ["Install the SDK", "Make your first call", "Run it"],
  action,
  secondaryAction,
  lineDelay = 90,
  className,
}: SdkQuickstartProps) {
  const agentId = useId();
  const [lang, setLang] = useState(snippets[0]?.label ?? "");
  const snippet = snippets.find((s) => s.label === lang) ?? snippets[0];
  const out = snippet?.output ?? output;
  const hasRun = snippets.some((s) => s.output) || output !== undefined;

  const [printed, setPrinted] = useState<number | null>(null);
  const [runFor, setRunFor] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const lines = out ? out.replace(/\s+$/, "").split("\n") : [];
  const running = printed !== null && printed < lines.length && runFor === lang;
  const done = printed !== null && printed >= lines.length && runFor === lang;

  const run = () => {
    clearInterval(timer.current);
    setRunFor(lang);
    if (reducedMotion() || lineDelay <= 0) {
      setPrinted(lines.length);
      return;
    }
    setPrinted(0);
    let n = 0;
    timer.current = setInterval(() => {
      n += 1;
      setPrinted(n);
      if (n >= lines.length) clearInterval(timer.current);
    }, lineDelay);
  };

  // A new language starts from a fresh terminal.
  const pick = (v: string) => {
    clearInterval(timer.current);
    setPrinted(null);
    setRunFor(null);
    setLang(v);
  };

  const shownOutput = runFor === lang && printed !== null ? lines.slice(0, printed).join("\n") : "";

  return (
    <section data-slot="sdk-quickstart" className={cn("@container mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20", className)}>
      <SectionHeading eyebrow={eyebrow} title={title} lead={lead} align="start" className="mb-10" />
      <div className={cn("grid gap-10", agentPrompt && "@4xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] @4xl:gap-12")}>
        <ol className="min-w-0">
          <Step n={1} title={stepTitles[0]}>
            {install.length > 1 ? (
              <Tabs defaultValue={install[0].label} variant="pill" size="sm">
                <TabsList aria-label="Package manager" className="max-w-full">
                  {install.map((c) => (
                    <TabsTrigger key={c.label} value={c.label}>
                      {c.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {install.map((c) => (
                  <TabsContent key={c.label} value={c.label} className="pt-2">
                    <CodeBlock code={c.command} language="bash" wrapToggle={false} aria-label={`Install with ${c.label}`} />
                  </TabsContent>
                ))}
              </Tabs>
            ) : install[0] ? (
              <CodeBlock code={install[0].command} language="bash" wrapToggle={false} aria-label="Install command" />
            ) : null}
          </Step>

          <Step n={2} title={stepTitles[1]} last={!hasRun}>
            {snippets.length > 1 ? (
              <Tabs value={lang} onValueChange={pick} variant="pill" size="sm">
                <TabsList aria-label="Language" className="max-w-full">
                  {snippets.map((s) => (
                    <TabsTrigger key={s.label} value={s.label}>
                      {s.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {snippets.map((s) => (
                  <TabsContent key={s.label} value={s.label} className="pt-2">
                    <CodeBlock code={s.code} language={s.language} filename={s.filename} lineNumbers />
                  </TabsContent>
                ))}
              </Tabs>
            ) : snippet ? (
              <CodeBlock code={snippet.code} language={snippet.language} filename={snippet.filename} lineNumbers />
            ) : null}
          </Step>

          {hasRun && (
            <Step n={3} title={stepTitles[2]} last>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <Button variant="secondary" size="sm" onClick={run} loading={running} disabled={!out}>
                    {done ? "Run again" : "Run"}
                  </Button>
                  <p aria-live="polite" className="text-[13px] text-muted-foreground">
                    {!out ? `No sample output for ${lang}.` : running ? "Running…" : done ? `Done · ${lines.length} ${lines.length === 1 ? "line" : "lines"} of output` : "Prints what the snippet returns."}
                  </p>
                </div>
                {runFor === lang && printed !== null && (
                  <CodeBlock code={shownOutput || " "} trim={false} language="text" label="Output" copy={done} wrapToggle={false} defaultWrap maxHeight={260} follow aria-label="Output" />
                )}
              </div>
            </Step>
          )}
        </ol>

        {agentPrompt && (
          <aside aria-labelledby={agentId} className="flex h-fit min-w-0 flex-col gap-4 rounded-xl border bg-card p-5 @4xl:sticky @4xl:top-6 sm:p-6">
            <div className="flex flex-col gap-1.5">
              <h3 id={agentId} className="text-[16px] leading-6 font-semibold">
                {agentTitle}
              </h3>
              {agentLead && <p className="text-[14px] leading-6 text-pretty text-muted-foreground">{agentLead}</p>}
            </div>
            <OpenInAi prompt={agentPrompt} providers={agentProviders ?? []} label="Setup prompt" copy={agentProviders?.length ? undefined : { footer: "Paste it into any coding agent that can run commands in your project." }} />
            {(action || secondaryAction) && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t pt-4">
                {action && <ActionButton action={action} size="md" />}
                {secondaryAction && <ArrowLink action={secondaryAction} />}
              </div>
            )}
          </aside>
        )}
      </div>
    </section>
  );
}
