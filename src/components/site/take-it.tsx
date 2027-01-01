"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { useCodeGate } from "@/components/auth/code-gate";
import { copyPending, installCommand, promptPath } from "@/lib/handoff";
import { hit } from "@/lib/hits";
import { writeClipboard } from "@/lib/some-uiux/utils";
import type { TakeItData } from "@/lib/take-it";
import { Icon } from "./icons";
import { explainFailure, retryable, useLazyPart } from "./lazy-part";
import { PickButton } from "./pick-button";
import { StageExample } from "./stage-example";
import { toast } from "./toast";

const TABS = ["prompt", "command", "code"] as const;
const NAME = { prompt: "Prompt", command: "Command", code: "Code" };
const loadCode = retryable(() => import("./code-sheet").then((m) => m.CodeSheet));

/**
 * How to take an item: a prompt for a coding agent, the command, or its code. The command is free. Copying the prompt and
 * opening the code ask for the sign-in on the gate's terms (useCodeGate), as everywhere. Or take it later: "Pick it". On a
 * phone both also stay at the foot of the screen while the card itself is out of view.
 *
 * On a stage it follows the example: one that needs another item of the page (the carousel of Testimonials) changes all
 * three, and the card says so. A pick is always the page, by its main item.
 */
export function TakeIt({ item }: { item: TakeItData }) {
  const { slug } = item;
  const shown = useContext(StageExample);
  const other = shown === undefined ? undefined : item.examples[shown];
  const { title, name, prompt, files } = other ?? item;
  const [tab, setTab] = useState<(typeof TABS)[number]>("prompt");
  const [code, setCode] = useState(false);
  const [done, setDone] = useState(false);
  const [away, setAway] = useState(false);
  const { run, view, locked } = useCodeGate();
  const Code = useLazyPart(loadCode, code);
  const why = Code.failed && explainFailure(Code.failed, "The code", Code.retry);
  const button = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    const el = button.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting), { rootMargin: "0px 0px -72px" });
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

  return (
    <div className="site-take">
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
      <div id="take-text" role="tabpanel" aria-labelledby={`take-${tab}`} className="site-says" data-long={tab === "prompt" || (tab === "code" && files.length > 5) ? "" : undefined}>
        {/* Always there, so that a change is read out. */}
        <p role="status">{other && `For ${title}`}</p>
        {tab === "prompt" && prompt}
        {tab === "command" && (
          <>
            <code>{installCommand(name)}</code>
            <p className="mt-2">Needs shadcn/ui in the project. Free, no account.</p>
          </>
        )}
        {tab === "code" && (
          <ul>
            {files.map(([file, kb]) => (
              <li key={file}>
                <b>{file}</b>
                <span>{kb} KB</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="site-take-row">
        <button ref={button} type="button" className="site-btn" data-fill="" onClick={act}>
          {tab !== "code" && <Icon name={done ? "check" : "copy"} />}
          {tab === "code" ? (locked ? "Sign in to read the code" : "Read the code") : `Copy ${tab}`}
        </button>
        <PickButton slug={slug} title={item.title} label />
      </div>
      <div className="site-dock site-g site-live" data-off={away ? undefined : ""}>
        <button type="button" className="site-btn" data-fill="" onClick={() => void copyPrompt()}>
          <Icon name={done ? "check" : "copy"} />
          Copy prompt
        </button>
        <PickButton slug={slug} title={item.title} label />
      </div>
      {code && Code.View && <Code.View name={name} title={title} onClose={() => setCode(false)} />}
      {code && why && (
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
