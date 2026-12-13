"use client";

import { useEffect, useRef, useState } from "react";
import { AiAnswer, type AnswerSource, type AnswerStatus } from "@/components/ui/some-uiux/ai-answer/ai-answer";
import { countWords, toPlainText } from "@/components/ui/some-uiux/ai-answer/ai-answer-utils";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { ThinkingState } from "@/components/ui/some-uiux/thinking-state/thinking-state";

/*
 * Chat: the composer, a thinking state and a streamed answer with citations. The answers come from a short script
 * about the kit itself (no model behind it), picked by the question's words; anything else gets an honest fallback.
 * It opens on one finished exchange, so the first frame is a conversation, not an empty state.
 */

const DOCS = {
  install: { title: "Installation", site: "Docs", url: "/docs/installation", excerpt: "Add items with the shadcn CLI from the registry URL." },
  intro: { title: "Introduction", site: "Docs", url: "/docs/introduction", excerpt: "Copied into your repo: the code is yours to change." },
  adapters: { title: "Adapters", site: "Docs", url: "/docs/adapters", excerpt: "Feed run events from your agent SDK into one run store." },
  theming: { title: "Theming", site: "Docs", url: "/docs/theming", excerpt: "Items read the shadcn/ui tokens, so your colours carry over." },
  customizer: { title: "Theme Customizer", site: "Kit", url: "/docs/theme-customizer", excerpt: "Presets, radius and scale, with the CSS to paste." },
} satisfies Record<string, AnswerSource>;

interface Script {
  match: RegExp;
  sources: AnswerSource[];
  text: string;
}

const SCRIPTS: Script[] = [
  {
    match: /install|add|cli|setup|start/i,
    sources: [DOCS.install, DOCS.intro],
    text: `Run the shadcn CLI with the item's registry URL, for example \`npx shadcn@latest add …/r/agent-plan.json\` [1].

- The code lands in your project, under \`components/ui/some-uiux\` [1].
- It is yours from then on: edit it like any file, nothing updates under you [2].`,
  },
  {
    match: /agent|sdk|run|tool|stream/i,
    sources: [DOCS.adapters, DOCS.intro],
    text: `Every agent view reads one **run store** that you feed with run events: actors, calls, tasks and approvals [1].

- Any stream can drive it, so the views work with the SDK you already use [1].
- Plans, tool calls, traces and approvals all update from the same events [2].`,
  },
  {
    match: /theme|colou?r|dark|brand|style|token/i,
    sources: [DOCS.theming, DOCS.customizer],
    text: `Items read the **shadcn/ui theme tokens**, so your colours, radius and dark mode carry over [1].

- Pick a preset in the Theme Customizer, then copy its CSS into \`globals.css\` [2].
- The theme playground further down this page shows it live.`,
  },
];

const FALLBACK: Script = {
  match: /.^/,
  sources: [DOCS.intro],
  text: `This playground answers from a short script, not a model, so it only knows about the kit. Try one of the suggestions, or read the introduction [1].`,
};

const SUGGESTIONS = ["How do I install a component?", "Does it work with my agent SDK?", "Can I use my own theme?"];

interface Turn {
  id: number;
  question: string;
  script: Script;
  status: AnswerStatus;
}

const THINK_MS = 900;
const WPS = 34;

const FIRST: Turn = { id: 0, question: SUGGESTIONS[1], script: SCRIPTS[1], status: "done" };

/** A question handed over from elsewhere on the page; a new `n` puts it in the composer again. */
export interface Prefill {
  text: string;
  n: number;
}

export default function PlayChat({ prefill, onPrefilled }: { prefill?: Prefill; onPrefilled?: () => void }) {
  const [turns, setTurns] = useState<Turn[]>([FIRST]);
  const [value, setValue] = useState("");
  const [announce, setAnnounce] = useState("");
  const timers = useRef<number[]>([]);
  const nextId = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // Follow new text only while the reader is at the bottom; scrolling up to read stops it. The opening exchange shows from its top.
  const stick = useRef(false);
  const busy = turns.some((t) => t.status === "thinking" || t.status === "streaming");

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // A handed-over question lands in the composer once per hand-over, focused and selected so typing replaces it; the
  // visitor sends it or types their own. The page is still scrolling to the playground, so focusing must not scroll.
  // Once delivered the owner forgets it (onPrefilled), so coming back to this tab later never refills or refocuses.
  const [placed, setPlaced] = useState(0);
  if (prefill && prefill.n !== placed) {
    setPlaced(prefill.n);
    setValue(prefill.text);
  }
  useEffect(() => {
    if (!prefill) return;
    const box = root.current?.querySelector<HTMLTextAreaElement>("textarea");
    if (box && document.activeElement !== box) {
      box.focus({ preventScroll: true });
      box.select();
    }
    onPrefilled?.();
  }, [prefill, onPrefilled]);

  useEffect(() => {
    const el = list.current;
    const inner = content.current;
    if (!el || !inner) return;
    const onScroll = () => {
      stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    };
    const ro = new ResizeObserver(() => {
      if (stick.current) el.scrollTop = el.scrollHeight;
    });
    el.addEventListener("scroll", onScroll, { passive: true });
    ro.observe(inner);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, []);

  const setStatus = (id: number, status: AnswerStatus) => setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, status } : t)));

  const ask = (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    const script = SCRIPTS.find((s) => s.match.test(q)) ?? FALLBACK;
    const id = ++nextId.current;
    stick.current = true;
    setTurns((ts) => [...ts.slice(-3), { id, question: q, script, status: "thinking" }]);
    setValue("");
    setAnnounce("");
    // A suggestion button unmounts once used: keep the keyboard in the composer.
    root.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
    const streamMs = Math.ceil((countWords(script.text) / WPS) * 1000) + 200;
    timers.current.push(
      window.setTimeout(() => setStatus(id, "streaming"), THINK_MS),
      window.setTimeout(() => {
        setStatus(id, "done");
        setAnnounce(`Answer: ${toPlainText(script.text, script.sources)}`);
      }, THINK_MS + streamMs),
    );
  };

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setTurns((ts) => ts.map((t) => (t.status === "thinking" || t.status === "streaming" ? { ...t, status: "stopped" } : t)));
  };

  return (
    <div ref={root} className="flex h-full min-h-0 flex-col">
      <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
        <div ref={content} className="flex flex-col gap-5">
          {turns.map((t) => (
            <div key={t.id} className="flex flex-col gap-3">
              <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-[14px] leading-6">{t.question}</p>
              {t.status === "thinking" ? (
                <ThinkingState steps={[{ id: "r", kind: "read", title: "Reading the docs", status: "running" }]} status="thinking" variant="compact" />
              ) : (
                <AiAnswer
                  text={t.script.text}
                  status={t.status}
                  sources={t.script.sources}
                  card={false}
                  wordsPerSecond={WPS}
                  reveal={t.status === "streaming"}
                  suggestions={t.status === "done" && t === turns[turns.length - 1] ? SUGGESTIONS.filter((s) => s !== t.question).slice(0, 2) : undefined}
                  onSuggestion={ask}
                />
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="flex-none px-3 pb-3 sm:px-4 sm:pb-4">
        <ChatComposer
          value={value}
          onValueChange={setValue}
          onSubmit={(m) => ask(m.text)}
          busy={busy}
          onStop={stop}
          placeholder="Ask about the kit…"
          footer={false}
          modeMenu={false}
          attachMenu={false}
          className="max-w-none"
        />
      </div>
      <div aria-live="polite" className="sr-only">
        {announce}
      </div>
    </div>
  );
}
