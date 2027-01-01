"use client";

import { useState } from "react";
import { useCodeGate } from "@/components/auth/code-gate";
import { kitItem, kitPromptPath } from "@/lib/kit-paths";
import { KitCopyButton } from "./kit-copy-button";

export interface KitUse {
  prompt: string;
  promptUrl: string;
  install: { newProject: string; existingTheme: string };
  /** Its photos stay on this site. */
  demoPictures: boolean;
}

const TABS = [
  ["prompt", "Prompt"],
  ["newProject", "New project"],
  ["existingTheme", "Existing project"],
] as const;

/** How to take a kit: a prompt for a coding agent, or the command for a new or an existing project. */
export function KitTake({ id, use, added }: { id: string; use: KitUse; /** The visitor's choices, as a last part of the prompt. */ added: string }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("prompt");
  const { locked } = useCodeGate();
  return (
    <>
      <div className="site-take">
        <div className="site-tabs" role="tablist" aria-label="How to take the kit">
          {TABS.map(([t, name], i) => (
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
              {name}
            </button>
          ))}
        </div>
        <div id="take-text" role="tabpanel" aria-labelledby={`take-${tab}`} className="site-says kit-says" data-long={tab === "prompt" && !added ? "" : undefined}>
          {tab === "prompt" ? (
            added ? (
              <p>The whole prompt for this kit, with your changes at the end: {added.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2).split(/[.,]\s|\s\(/)[0]).join("; ")}.</p>
            ) : (
              use.prompt.replace(/\s+/g, " ").slice(0, 720)
            )
          ) : (
            <>
              <code>{use.install[tab]}</code>
              <p className="mt-2">{tab === "newProject" ? "Adds the pages, items, colours and fonts, and replaces the project’s theme." : "Adds the pages and items. Your colours and fonts stay, so it will not look like the pictures."}</p>
            </>
          )}
        </div>
        {tab === "prompt" ? (
          <KitCopyButton key="prompt" item={kitItem(id)} kind="kit_prompt" text={added ? `${use.prompt}\n${added}` : use.prompt} label="Copy prompt" look="primary" />
        ) : (
          <KitCopyButton key={tab} item={kitItem(id)} kind="kit_command" text={use.install[tab]} label="Copy command" look="primary" />
        )}
      </div>
      <p className="kit-note">
        <a href={kitPromptPath(id)} title={use.promptUrl}>
          Read the whole prompt
        </a>
        {locked && ". Copying takes a free account; its address is open to everyone, and to your agent."}
      </p>
    </>
  );
}
