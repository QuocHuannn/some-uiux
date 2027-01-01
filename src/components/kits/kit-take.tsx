"use client";

import { useEffect, useRef, useState } from "react";
import { useCodeGate, useCommandFirst } from "@/components/auth/code-gate";
import { CommandText } from "@/components/docs/command-text";
import { explainFailure, retryable, useLazyPart } from "@/components/site/lazy-part";
import { Choices } from "@/components/site/take-head";
import { toast } from "@/components/site/toast";
import { kitItem, kitPromptPath } from "@/lib/kit-paths";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { KitCopyButton } from "./kit-copy-button";

export interface KitUse {
  prompt: string;
  install: { newProject: string; existingTheme: string };
}

const TABS = [
  ["prompt", "Prompt"],
  ["command", "Command"],
] as const;
const loadPrompt = retryable(() => import("@/components/site/prompt-sheet").then((m) => m.PromptSheet));

/**
 * How to take a kit: a prompt for a coding agent, or the command, with the kit's colours and fonts or without. The card of an item
 * (components/site/take-it.tsx) with a kit's own words; signed out it opens on the command, which needs no account. On a phone
 * its button stands at the foot while the card is out of view.
 */
export function KitTake({ id, name, use, added }: { id: string; name: string; use: KitUse; /** The visitor's choices, as a last part of the prompt. */ added: string }) {
  const first = useCommandFirst() ? "command" : "prompt";
  const [chosen, setTab] = useState<(typeof TABS)[number][0]>();
  const tab = chosen ?? first;
  const [install, setInstall] = useState<keyof KitUse["install"]>("newProject");
  const [whole, setWhole] = useState(false);
  const [away, setAway] = useState(false);
  const { run, locked } = useCodeGate({ item: kitItem(id), kind: "kit_prompt" });
  const Whole = useLazyPart(loadPrompt, whole);
  const why = whole && Whole.failed && explainFailure(Whole.failed, "The prompt", Whole.retry);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = card.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const prompt = added ? `${use.prompt}\n${added}` : use.prompt;
  const copy =
    tab === "prompt" ? (
      <KitCopyButton key="prompt" item={kitItem(id)} kind="kit_prompt" text={prompt} label="Copy prompt" look="primary" />
    ) : (
      <KitCopyButton key={install} item={kitItem(id)} kind="kit_command" text={use.install[install]} label="Copy command" look="primary" />
    );
  return (
    <div ref={card} className="site-take">
      <div className="site-tabs" role="tablist" aria-label="How to take the kit">
        {TABS.map(([t, label], i) => (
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
              const [to] = TABS[(i + step + TABS.length) % TABS.length];
              setTab(to);
              document.getElementById(`take-${to}`)?.focus();
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div id="take-text" role="tabpanel" aria-labelledby={`take-${tab}`} className="site-says" data-tall="">
        {tab === "prompt" ? (
          <>
            {/* Always there, so that a change is read out. */}
            <p role="status">{added && "With your changes at its end"}</p>
            <p className="site-says-text" data-short={added ? "" : undefined}>
              {use.prompt.replace(/\s+/g, " ").slice(0, 300)}
            </p>
            {!locked && (
              <button type="button" className="site-link" onClick={() => setWhole(true)}>
                Read all
              </button>
            )}
          </>
        ) : (
          <>
            <Choices
              label="What to install"
              items={[
                { id: "newProject", title: "With its colours" },
                { id: "existingTheme", title: "Keep my colours" },
              ]}
              value={install}
              onChange={setInstall}
            />
            <code>
              <CommandText text={use.install[install]} />
            </code>
            <p className="mt-1">Needs shadcn/ui in the project. Free, no account.</p>
          </>
        )}
      </div>
      <div className="site-take-row">{copy}</div>
      <div className="site-dock site-g" data-off={away ? undefined : ""}>
        {copy}
      </div>
      {whole && Whole.View && (
        <Whole.View
          src={kitPromptPath(id)}
          title={name}
          onCopy={() =>
            void run(async () => {
              await writeClipboard(prompt);
              toast(`Prompt for ${name} copied. Paste it to your agent.`);
            }).catch(() => toast("Could not copy: the browser blocked the clipboard"))
          }
          onClose={() => setWhole(false)}
        />
      )}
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
