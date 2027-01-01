"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/site/icons";
import { toast } from "@/components/site/toast";
import { installCommand } from "@/lib/handoff";
import { writeClipboard } from "@/lib/some-uiux/utils";
import type { HomeSite } from "../data";

const ID = "home-take";

/**
 * What to hand over for the site on stage: a prompt for a coding agent, the same thing as a shell command, or the agent
 * skills. Free and without an account. Real tabs (arrow keys, Home, End), and the card keeps its height whichever is open.
 * Where the browser blocks the clipboard the text is selected instead, so Ctrl+C or ⌘C copies it.
 */
export function HandOver({ site, prompt, skills, onTake }: { site: HomeSite; prompt: string; skills: number; onTake: () => void }) {
  const tabs = [
    { id: "prompt", label: "Prompt", button: "Copy prompt", text: prompt, said: `Prompt for your ${site.ask} copied. Paste it to your agent.` },
    { id: "command", label: "Command", button: "Copy command", text: installCommand(site.name), said: "Command copied. Run it in your project." },
    ...(skills > 0 ? [{ id: "skills", label: "Agent skills", button: "Copy command", text: installCommand("some-uiux-skills"), said: `Command copied. It adds ${skills} skills that teach your agent the kit.` }] : []),
  ];
  const [tab, setTab] = useState(0);
  const [done, setDone] = useState(false);
  const source = useRef<HTMLElement>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const now = tabs[tab];

  const copy = async () => {
    onTake();
    try {
      await writeClipboard(now.text);
      toast(now.said);
      setDone(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setDone(false), 1600);
    } catch {
      if (source.current) window.getSelection()?.selectAllChildren(source.current);
      toast("The browser blocked copying. The text is selected: press Ctrl+C or ⌘C.");
    }
  };
  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: tab + 1, ArrowLeft: tab - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = (to + tabs.length) % tabs.length;
    setTab(i);
    document.getElementById(`${ID}-${tabs[i].id}`)?.focus();
  };

  return (
    <div className="site-take home-take">
      <div className="site-tabs" role="tablist" aria-label="Ways to start" onKeyDown={onKey}>
        {tabs.map((t, i) => (
          <button key={t.id} type="button" role="tab" id={`${ID}-${t.id}`} aria-selected={i === tab} aria-controls={`${ID}-text`} tabIndex={i === tab ? 0 : -1} onClick={() => setTab(i)}>
            {t.label}
          </button>
        ))}
      </div>
      <div id={`${ID}-text`} role="tabpanel" aria-labelledby={`${ID}-${now.id}`} className="site-says" data-long={now.id === "prompt" ? "" : undefined}>
        {now.id === "prompt" ? <span ref={source}>{now.text}</span> : <code ref={source}>{now.text}</code>}
      </div>
      <button type="button" className="site-btn" data-fill="" onClick={() => void copy()}>
        <Icon name={done ? "check" : "copy"} />
        {now.button}
      </button>
    </div>
  );
}
