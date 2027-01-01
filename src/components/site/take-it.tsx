"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { useCodeGate, useCommandFirst } from "@/components/auth/code-gate";
import { CommandText } from "@/components/docs/command-text";
import { copyPending, installCommand, promptPath } from "@/lib/handoff";
import { hit } from "@/lib/hits";
import { writeClipboard } from "@/lib/some-uiux/utils";
import type { TakeItData } from "@/lib/take-it";
import { Icon } from "./icons";
import { explainFailure, retryable, useLazyPart } from "./lazy-part";
import { SaveButton } from "./save-button";
import { StageExample } from "./stage-example";
import { toast } from "./toast";

const TABS = ["prompt", "command", "code"] as const;
const NAME = { prompt: "Prompt", command: "Command", code: "Code" };
const loadCode = retryable(() => import("./code-sheet").then((m) => m.CodeSheet));
const loadPrompt = retryable(() => import("./prompt-sheet").then((m) => m.PromptSheet));
/** What the prompt and the code say before the press when they need the free account. */
const SIGN_IN = { prompt: "Sign in free to copy", code: "Sign in free to read" };
/** How many files the card names before "4 more". */
const FILES = 2;

/**
 * How to take an item: a prompt for a coding agent, the command, or its code. Or save it for later. The command is free and
 * needs no account, so signed out the card opens on it; the prompt and the code say on their button that they need the free
 * account, before the press. Every text on the card is whole lines; "Read all" opens the prompt. On a phone the card's own
 * copy button and "Save" stand at the foot of the screen while the card itself is out of view, never at the same time.
 *
 * On a stage it follows the example: one that needs another item of the page (the carousel of Testimonials) changes all
 * three, and the card says so. Saving always saves the page.
 */
export function TakeIt({ item }: { item: TakeItData }) {
  const { slug } = item;
  const shown = useContext(StageExample);
  const other = shown === undefined ? undefined : item.examples[shown];
  const { title, name, prompt, files } = other ?? item;
  const first = useCommandFirst() ? "command" : "prompt";
  const [chosen, setTab] = useState<(typeof TABS)[number]>();
  const tab = chosen ?? first;
  const [code, setCode] = useState(false);
  const [whole, setWhole] = useState(false);
  const [done, setDone] = useState(false);
  const [away, setAway] = useState(false);
  const { run, view, locked } = useCodeGate();
  const Code = useLazyPart(loadCode, code);
  const Whole = useLazyPart(loadPrompt, whole);
  const why = (code && Code.failed && explainFailure(Code.failed, "The code", Code.retry)) || (whole && Whole.failed && explainFailure(Whole.failed, "The prompt", Whole.retry));
  const card = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    const el = card.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const said = (text: string) => {
    toast(text);
    setDone(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), 1600);
  };
  const copyPrompt = () =>
    run(
      async () => {
        const text = fetch(promptPath(slug, other && shown)).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))));
        await copyPending(text, writeClipboard);
        said(`Prompt for ${title} copied. Paste it to your agent.`);
      },
      { item: slug, kind: "prompt" },
    ).catch(() => toast("Could not copy the prompt. Check your connection and try again."));
  const copyCommand = async () => {
    try {
      await writeClipboard(installCommand(name));
      hit({ type: "item_command", key: name });
      said("Command copied. Run it in your project.");
    } catch {
      toast("Could not copy: the browser blocked the clipboard");
    }
  };
  const act = { prompt: () => void copyPrompt(), command: () => void copyCommand(), code: () => void view(() => setCode(true)) }[tab];

  // The bar on a phone copies what the card shows; for the code, which is read and not copied, what the card opens on.
  const bar = tab === "code" ? first : tab;

  return (
    <div ref={card} className="site-take">
      <div className="site-tabs" role="tablist" aria-label="How to take it">
        {TABS.map((t, i) => (
          <button
            key={t}
            type="button"
            role="tab"
            id={`take-${t}`}
            aria-selected={tab === t}
            aria-controls="take-text"
            tabIndex={tab === t ? 0 : -1}
            onClick={() => setTab(t)}
            onKeyDown={(e) => {
              const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
              if (!step) return;
              e.preventDefault();
              const to = TABS[(i + step + TABS.length) % TABS.length];
              setTab(to);
              document.getElementById(`take-${to}`)?.focus();
            }}
          >
            {NAME[t]}
          </button>
        ))}
      </div>
      <div id="take-text" role="tabpanel" aria-labelledby={`take-${tab}`} className="site-says">
        {/* Always there, so that a change is read out. */}
        <p role="status">{other && `For ${title}`}</p>
        {tab === "prompt" && (
          <>
            <p className="site-says-text" data-short={other ? "" : undefined}>
              {prompt}
            </p>
            {!locked && (
              <button type="button" className="site-link" onClick={() => void view(() => setWhole(true))}>
                Read all
              </button>
            )}
          </>
        )}
        {tab === "command" && (
          <>
            <code>
              <CommandText text={installCommand(name)} />
            </code>
            <p className="mt-1">Needs shadcn/ui in the project. Free, no account.</p>
          </>
        )}
        {tab === "code" && (
          <ul>
            {files.slice(0, files.length === FILES + 1 ? FILES + 1 : FILES).map(([file, kb]) => (
              <li key={file}>
                <b>{file}</b>
                <span>{kb} KB</span>
              </li>
            ))}
            {files.length > FILES + 1 && <li>and {files.length - FILES} more files</li>}
          </ul>
        )}
      </div>
      <div className="site-take-row">
        <button type="button" className="site-btn" data-fill="" onClick={act}>
          {tab !== "code" && !(locked && tab === "prompt") && <Icon name={done ? "check" : "copy"} />}
          {locked && tab !== "command" ? SIGN_IN[tab] : tab === "code" ? "Read the code" : `Copy ${tab}`}
        </button>
        <SaveButton slug={slug} title={item.title} />
      </div>
      <div className="site-dock site-g site-live" data-off={away ? undefined : ""}>
        <button type="button" className="site-btn" data-fill="" onClick={() => void (bar === "prompt" ? copyPrompt() : copyCommand())}>
          {!(locked && bar === "prompt") && <Icon name={done ? "check" : "copy"} />}
          {locked && bar === "prompt" ? SIGN_IN.prompt : `Copy ${bar}`}
        </button>
        <SaveButton slug={slug} title={item.title} />
      </div>
      {whole && Whole.View && <Whole.View src={promptPath(slug, other && shown)} title={title} onCopy={() => void copyPrompt()} onClose={() => setWhole(false)} />}
      {code && Code.View && <Code.View name={name} title={title} onClose={() => setCode(false)} />}
      {why && (
        <p role="alert" className="px-3 pt-3">
          {why.text}{" "}
          <button type="button" className="site-link" onClick={why.act}>
            {why.label}
          </button>
        </p>
      )}
    </div>
  );
}
