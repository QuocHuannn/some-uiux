"use client";

import { useRef, useState } from "react";
import { useCodeGate, useCommandFirst } from "@/components/auth/code-gate";
import { CommandText } from "@/components/docs/command-text";
import { NextLink } from "@/components/docs/next-link";
import { track } from "@/lib/auth/client";
import { installAllCommand, picksPrompt, type PickedItem } from "@/lib/handoff";
import { hit } from "@/lib/hits";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { Icon } from "./icons";
import { clearPicks, restorePicks, togglePick, usePicks } from "./picks";
import type { SearchEntry } from "./search-index";
import { useSearchIndex } from "./search-state";
import { Sheet } from "./sheet";
import { groundVars } from "./thing";
import { ThingPic } from "./thing-pic";
import { toast } from "./toast";

const KIND: Record<string, string> = { Components: "component", Blocks: "block", Templates: "template", Flows: "flow" };

/**
 * Everything saved, and one prompt or one command that brings all of it. The command is free; so signed out the
 * sheet opens on it, and the prompt says on its button that it needs the free account. Names and pictures come from the search index, fetched when this opens.
 */
export function PicksSheet({ onClose }: { onClose: () => void }) {
  const picks = usePicks();
  const { index, failed } = useSearchIndex(true);
  const first = useCommandFirst() ? "command" : "prompt";
  const [chosen, setTab] = useState<"prompt" | "command">();
  const tab = chosen ?? first;
  const { allow, status, locked } = useCodeGate();
  /** What "Clear" took off, until the sheet is closed. */
  const [cleared, setCleared] = useState<readonly string[]>([]);
  const list = useRef<HTMLUListElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const by = new Map(index?.entries.map((e) => [e.slug, e]));
  // A slug whose page is gone is left out of the hand-over; it can still be taken off the list.
  const entries = picks.flatMap((slug) => by.get(slug) ?? []);
  const items = entries.flatMap((e): PickedItem[] => (e.install ? [{ slug: e.slug, title: e.title, install: e.install, kind: KIND[e.section] ?? "component" }] : []));
  const text = tab === "prompt" ? picksPrompt(items) : installAllCommand(items.map((i) => i.install));
  const things = `${items.length} ${items.length === 1 ? "thing" : "things"}`;

  const copy = async () => {
    if (tab === "prompt") {
      if (!allow({ item: items[0].slug, kind: "prompt" })) return;
      if (status === "signed-in") for (const i of items.slice(1)) track({ type: "copy_code", item: i.slug, kind: "prompt" });
    } else for (const i of items) hit({ type: "item_command", key: i.install });
    try {
      await writeClipboard(text);
      toast(tab === "prompt" ? `One prompt for ${things} copied. Paste it to your agent.` : `One command for ${things} copied. Run it in your project.`);
    } catch {
      toast("Could not copy: the browser blocked the clipboard");
    }
  };
  const remove = (e: SearchEntry | undefined, slug: string) => {
    // The button goes with its tile: the focus moves to the next one first, so the keyboard keeps its place.
    const row = list.current?.children[picks.indexOf(slug)];
    ((row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector("button") ?? close.current)?.focus();
    togglePick(slug);
    toast(`${e?.title ?? slug} is no longer saved`);
  };

  return (
    <Sheet label="Saved" className="site-picks" onClose={onClose}>
      <header>
        <h2 className="text-[22px] font-[640] [font-stretch:88%]">Saved</h2>
        <span className="flex items-center gap-2">
          {picks.length > 1 && (
            <button
              type="button"
              className="site-btn"
              onClick={() => {
                setCleared(picks);
                clearPicks();
              }}
            >
              Clear
            </button>
          )}
          <button ref={close} type="button" className="site-ib" aria-label="Close the list" data-first="" onClick={onClose}>
            <Icon name="close" />
          </button>
        </span>
      </header>
      {picks.length === 0 ? (
        <div className="flex flex-col items-start gap-4 px-5 py-3">
          {cleared.length > 0 ? (
            <>
              <p className="site-lead">Your list is empty now.</p>
              {/* It takes the focus from the button that is gone. */}
              <button
                type="button"
                className="site-btn"
                data-fill=""
                autoFocus
                onClick={() => {
                  close.current?.focus();
                  restorePicks(cleared);
                }}
              >
                Bring the {cleared.length} back
              </button>
            </>
          ) : (
            <p className="site-lead">Nothing saved yet. Press Save on anything you like, then copy one prompt or one command for all of it. The list stays in this browser.</p>
          )}
          <NextLink href="/docs/gallery" className="site-btn">
            Browse the library
          </NextLink>
        </div>
      ) : (
        <>
          <ul ref={list} aria-label="Saved things" aria-busy={!index && !failed} className="site-saved">
            {picks.map((slug) => {
              const e = by.get(slug);
              const name = e?.title ?? slug.replace(/^template-/, "").replace(/-/g, " ");
              const gone = index && !e ? "No longer here" : e && !e.install ? "Nothing to install" : undefined;
              const face = (
                <>
                  <span className="site-pic site-g" style={groundVars(e?.ground)}>
                    {e?.picture && e.ground && <ThingPic thing={{ slug: e.picture, n: 0, ground: e.ground }} sizes="96px" />}
                  </span>
                  <span>
                    <b>{name}</b>
                    <span>{gone ?? (e ? `${e.section.replace(/s$/, "")}${e.category ? `, ${e.category}` : ""}` : "")}</span>
                  </span>
                </>
              );
              return (
                <li key={slug}>
                  {/* A page that is gone has nowhere to lead. */}
                  {index && !e ? <span>{face}</span> : <NextLink href={e?.href ?? `/docs/${slug}`}>{face}</NextLink>}
                  <button type="button" className="site-btn" data-small="" aria-label={`Remove ${name}`} onClick={() => remove(e, slug)}>
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="site-take">
            {failed ? (
              <p role="status" className="p-3">
                The names of these things could not load. Check your connection, then open the list again.
              </p>
            ) : (
              <>
                <div className="site-tabs" role="tablist" aria-label="How to take them">
                  {(["prompt", "command"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="tab"
                      id={`picks-${t}`}
                      aria-selected={tab === t}
                      aria-controls="picks-text"
                      tabIndex={tab === t ? 0 : -1}
                      onClick={() => setTab(t)}
                      onKeyDown={(e) => {
                        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                        const other = t === "prompt" ? "command" : "prompt";
                        setTab(other);
                        document.getElementById(`picks-${other}`)?.focus();
                      }}
                    >
                      {t === "prompt" ? "Prompt" : "Command"}
                    </button>
                  ))}
                </div>
                <div id="picks-text" role="tabpanel" aria-labelledby={`picks-${tab}`} className="site-says">
                  {items.length > 0 && (tab === "prompt" ? <p className="site-says-text">{text.replace(/```\w*\n?/g, "").replace(/\n+/g, " ")}</p> : <code className="site-says-text"><CommandText text={text} /></code>)}
                </div>
                <button type="button" className="site-btn" data-fill="" disabled={!items.length} onClick={() => void copy()}>
                  {!(locked && tab === "prompt") && <Icon name="copy" />}
                  {locked && tab === "prompt" && items.length ? "Sign in free to copy" : items.length ? `Copy one ${tab} for ${things}` : index ? "Nothing here can be installed" : "Loading…"}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </Sheet>
  );
}
