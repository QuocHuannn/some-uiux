"use client";
/**
 * Original some-uiux design.
 *
 * SdkQuickstart: the developer section of a landing page. Three numbered steps (install with a package manager switch,
 * a short snippet in language tabs, and "Run it" with the output printing line by line), beside a card that hands the
 * whole setup to a coding agent as a prompt to copy (OpenInAi). Built from CodeBlock, Tabs and OpenInAi. An optional
 * key step (`apiKey`) generates a project key and writes it wherever a snippet says {{key}}.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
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

export interface QuickstartApiKey {
  /** The file the key goes in, such as the project's dotenv file. */
  filename: string;
  /** What to put in it, with {{key}} where the key goes, e.g. "CORVALYN_API_KEY={{key}}". */
  code: string;
  /** Stands in for {{key}}, highlighted, until there is a key; copies verbatim. Default "YOUR_API_KEY". */
  placeholder?: string;
  /** A key the reader already has (signed in): shown everywhere, and the create button is hidden. */
  value?: string;
  /** Creates a real key. A rejection shows its message and turns the button into Try again; the signal aborts when the section unmounts or another key is requested. Without it a sample key is made in the page and the step says so. */
  generate?: (signal: AbortSignal) => Promise<string>;
  /** Called with each new key. */
  onGenerate?: (key: string) => void;
  /** Step title. Default "Set the API key". */
  title?: ReactNode;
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
  /** Adds a key step after the install: generate a key and see it in the key file and in every snippet that says {{key}}. */
  apiKey?: QuickstartApiKey;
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
        <h3 className="font-heading flex min-h-7 items-center text-[16px] leading-6 font-semibold">
          <span className="sr-only">Step {n}: </span>
          {title}
        </h3>
        {children}
      </div>
    </li>
  );
}

const KeyIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="5.5" cy="10.5" r="3" />
    <path d="m7.6 8.4 5.65-5.65M11.5 4.5l1.75 1.75M9.75 6.25l1.25 1.25" />
  </svg>
);
const CopyIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
    <path d="M10.75 5.25V4A1.75 1.75 0 0 0 9 2.25H4A1.75 1.75 0 0 0 2.25 4v5A1.75 1.75 0 0 0 4 10.75h1.25" />
  </svg>
);

/** A sample key made in the page, for demos without a key service. */
function sampleKey(): string {
  const abc = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return `demo_key_${Array.from(bytes, (b) => abc[b % abc.length]).join("")}`;
}

/** The key file of the key step. A new key wipes in from the left, then its tint fades; reduced motion swaps it in place. */
function KeyFile({ filename, code, keyText, isPlaceholder }: { filename: string; code: string; keyText: string; isPlaceholder: boolean }) {
  const slot = useRef<HTMLSpanElement>(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (isPlaceholder || reducedMotion()) return;
    slot.current?.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 340, easing: "cubic-bezier(.2,.7,.2,1)" });
  }, [keyText, isPlaceholder]);
  const parts = code.split("{{key}}");
  const copy = async () => {
    try {
      await writeClipboard(parts.join(keyText));
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="min-w-0 overflow-hidden rounded-[min(12px,calc(var(--radius,1rem)*99))] border border-border bg-muted/50 shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:bg-muted/30">
      <div className="flex min-h-10 items-center justify-between gap-2 border-b border-border py-1 pr-1.5 pl-3.5">
        <span className="min-w-0 truncate font-mono text-[12.5px] text-foreground">{filename}</span>
        <Button variant="ghost" size="sm" className="flex-none text-muted-foreground [&_svg]:size-3.5" icon={<CopyIcon />} onClick={copy} aria-label={copied ? "Copied" : `Copy ${filename}`}>
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      {/* Wraps rather than scrolls, so a long key never needs a keyboard-scrollable region. */}
      <pre dir="ltr" className="m-0 px-3.5 py-3 font-mono text-[12.5px] leading-[1.7] whitespace-pre-wrap [overflow-wrap:anywhere]">
        <code>
          {parts.map((p, i) => (
            <span key={i}>
              {p}
              {i < parts.length - 1 && (
                <span
                  ref={i === 0 ? slot : undefined}
                  data-placeholder={isPlaceholder}
                  className="inline-block max-w-full rounded-[4px] bg-[color-mix(in_oklab,var(--primary)_14%,transparent)] px-0.5 text-foreground transition-[background-color] delay-700 duration-700 data-[placeholder=false]:bg-transparent motion-reduce:transition-none"
                >
                  {keyText}
                </span>
              )}
            </span>
          ))}
        </code>
      </pre>
      <p className="sr-only" aria-live="polite">
        {copied ? "Copied" : ""}
      </p>
    </div>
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
  apiKey,
  className,
}: SdkQuickstartProps) {
  const agentId = useId();
  const [made, setMade] = useState<string | null>(null);
  const [keyState, setKeyState] = useState<{ phase: "idle" | "loading" | "failed"; message?: string; simulated?: boolean }>({ phase: "idle" });
  const keyAbort = useRef<AbortController | null>(null);
  useEffect(() => () => keyAbort.current?.abort(), []);
  const placeholder = apiKey?.placeholder ?? "YOUR_API_KEY";
  const keyText = apiKey?.value ?? made ?? placeholder;
  const fill = (code: string) => (apiKey ? code.split("{{key}}").join(keyText) : code);
  const makeKey = async () => {
    if (!apiKey) return;
    keyAbort.current?.abort();
    const ctrl = new AbortController();
    keyAbort.current = ctrl;
    setKeyState({ phase: "loading" });
    try {
      const key = apiKey.generate
        ? await apiKey.generate(ctrl.signal)
        : await new Promise<string>((resolve, reject) => {
            const t = setTimeout(() => resolve(sampleKey()), 700);
            ctrl.signal.addEventListener("abort", () => {
              clearTimeout(t);
              reject(new DOMException("Aborted", "AbortError"));
            });
          });
      if (ctrl.signal.aborted) return;
      setMade(key);
      setKeyState({ phase: "idle", simulated: !apiKey.generate });
      apiKey.onGenerate?.(key);
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setKeyState({ phase: "failed", message: err instanceof Error && err.message ? err.message : "The key could not be created." });
    }
  };
  const [picked, setLang] = useState("");
  const snippet = snippets.find((s) => s.label === picked) ?? snippets[0];
  const lang = snippet?.label ?? "";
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

          {apiKey && (
            <Step n={2} title={apiKey.title ?? "Set the API key"}>
              <div className="flex flex-col gap-2">
                <KeyFile filename={apiKey.filename} code={apiKey.code} keyText={keyText} isPlaceholder={keyText === placeholder} />
                {apiKey.value === undefined && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Button variant={made ? "secondary" : "primary"} size="sm" className="[&_svg]:size-3.5" icon={<KeyIcon />} loading={keyState.phase === "loading"} onClick={makeKey}>
                      {keyState.phase === "failed" ? "Try again" : made ? "Create another" : "Create key"}
                    </Button>
                    <p aria-live="polite" className={cn("min-w-0 text-[13px] text-muted-foreground", keyState.phase === "failed" && "text-red-600 dark:text-red-400")}>
                      {keyState.phase === "loading"
                        ? "Creating a key…"
                        : keyState.phase === "failed"
                          ? keyState.message
                          : made
                            ? keyState.simulated
                              ? "Sample key made in this page; nothing was sent. The snippets below use it."
                              : "New key added. The snippets below use it."
                            : `Or paste your own key in place of ${placeholder}.`}
                    </p>
                  </div>
                )}
              </div>
            </Step>
          )}

          <Step n={apiKey ? 3 : 2} title={stepTitles[1]} last={!hasRun}>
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
                    <CodeBlock code={fill(s.code)} language={s.language} filename={s.filename} lineNumbers />
                  </TabsContent>
                ))}
              </Tabs>
            ) : snippet ? (
              <CodeBlock code={fill(snippet.code)} language={snippet.language} filename={snippet.filename} lineNumbers />
            ) : null}
          </Step>

          {hasRun && (
            <Step n={apiKey ? 4 : 3} title={stepTitles[2]} last>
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
              <h3 id={agentId} className="font-heading text-[16px] leading-6 font-semibold">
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
