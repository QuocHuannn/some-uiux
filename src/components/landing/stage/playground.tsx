"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Spotlight } from "@/components/ui/some-uiux/spotlight/spotlight";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { cn } from "@/lib/some-uiux/utils";
import { BEZEL_INNER, BEZEL_OUTER, FOCUS } from "../section";
import { GLYPH } from "../icons";
import { TRY_CHAT_EVENT, type TryChatDetail } from "./hero-scene";
import type { Prefill } from "./play-chat";
import { useNear } from "./use-near";

/*
 * The interactive playground: five live compositions of kit components behind tabs. Nothing loads until the section
 * comes near the viewport, each composition is its own chunk, and only the selected tab is mounted. The hero's
 * composer hands over to it (TRY_CHAT_EVENT): the Chat tab opens with the hero's question in its composer, focused
 * and selected in the same click (so the very next keystroke lands there), then the page scrolls to it.
 */

type ChatPanel = typeof import("./play-chat").default;

function Loading() {
  return (
    <div className="grid h-full place-items-center">
      <span className="size-5 animate-spin rounded-full border-2 border-foreground/15 border-t-foreground/60 motion-reduce:animate-none" aria-hidden="true" />
      <span className="sr-only">Loading the demo</span>
    </div>
  );
}

const PANELS = {
  agents: dynamic(() => import("./play-agents"), { ssr: false, loading: Loading }),
  review: dynamic(() => import("./play-review"), { ssr: false, loading: Loading }),
  voice: dynamic(() => import("./play-voice"), { ssr: false, loading: Loading }),
  data: dynamic(() => import("./play-data"), { ssr: false, loading: Loading }),
};
type Key = keyof typeof PANELS | "chat";
/** The sticky site header's height, and the air kept under the panel when the hero hands over to the chat. */
const HEADER = 80;
const GAP = 16;


const TABS: { key: Key; label: string; icon: ReactNode; title: string; text: string; try: string; parts: { slug: string; title: string }[] }[] = [
  {
    key: "chat",
    label: "Chat",
    icon: (
      <svg {...GLYPH}>
        <path d="M2.75 4.5a2 2 0 0 1 2-2h6.5a2 2 0 0 1 2 2v4.25a2 2 0 0 1-2 2H7l-3 2.5v-2.5h0a1.25 1.25 0 0 1-1.25-1.25Z" />
      </svg>
    ),
    title: "A chat that streams",
    text: "The composer, a thinking state and an answer that streams in word by word, with citations that light up their sources.",
    try: "Ask a question or pick a suggestion, then hover a citation.",
    parts: [
      { slug: "chat-composer", title: "Chat Composer" },
      { slug: "ai-answer", title: "AI Answer" },
      { slug: "thinking-state", title: "Thinking State" },
    ],
  },
  {
    key: "agents",
    label: "Agents",
    icon: (
      <svg {...GLYPH}>
        <path d="M2.5 4h6M4.5 8h7M7 12h6.5" />
        <circle cx="2.5" cy="4" r="0.5" fill="currentColor" />
      </svg>
    ),
    title: "Scrub an agent run",
    text: "A lead agent hands work to a researcher and a writer. The trace and the plan follow the run’s clock as you drag it.",
    try: "Drag the scrubber, or focus it and use the arrow keys.",
    parts: [
      { slug: "trace-waterfall", title: "Trace Waterfall" },
      { slug: "timeline-scrubber", title: "Timeline Scrubber" },
      { slug: "agent-plan", title: "Agent Plan" },
    ],
  },
  {
    key: "review",
    label: "Review",
    icon: (
      <svg {...GLYPH}>
        <path d="M8 1.75 3 3.75v4c0 3 2.1 5.4 5 6.5 2.9-1.1 5-3.5 5-6.5v-4l-5-2Z" />
        <path d="m5.75 8 1.6 1.6 3-3.1" />
      </svg>
    ),
    title: "Approve a tool call",
    text: "The agent stops before it emails a thousand customers. Approve and the call runs; deny and it never does.",
    try: "Read the draft, then approve or deny it.",
    parts: [
      { slug: "approval-prompt", title: "Approval Prompt" },
      { slug: "tool-call-card", title: "Tool Call Card" },
    ],
  },
  {
    key: "voice",
    label: "Voice",
    icon: (
      <svg {...GLYPH}>
        <path d="M2.5 7v2M5 5v6M8 3v10M11 5v6M13.5 7v2" />
      </svg>
    ),
    title: "Call a voice agent",
    text: "A call overlay with a live voice field and a transcript that fills in as the call goes. Mute, hold, record and end all work.",
    try: "Start the call, then put it on hold or mute yourself.",
    parts: [
      { slug: "call-overlay", title: "Call Overlay" },
      { slug: "waveform", title: "Waveform" },
    ],
  },
  {
    key: "data",
    label: "Data",
    icon: (
      <svg {...GLYPH}>
        <rect x="2.25" y="2.75" width="11.5" height="10.5" rx="1.75" />
        <path d="M2.25 6.25h11.5M6.25 6.25v7" />
      </svg>
    ),
    title: "Sort and filter runs",
    text: "A week of agent runs in a data table with search, filters and sorting, over a chart that switches metric.",
    try: "Search a task, filter by status, sort by cost.",
    parts: [
      { slug: "data-table", title: "Data Table" },
      { slug: "chart", title: "Chart" },
      { slug: "segmented-control", title: "Segmented Control" },
    ],
  },
];

export function Playground() {
  const [tab, setTab] = useState<Key>("chat");
  const [ref, approached] = useNear("300px");
  const [asked, setAsked] = useState(false);
  const near = approached || asked;
  const [prefill, setPrefill] = useState<Prefill>();
  const onPrefilled = useCallback(() => setPrefill(undefined), []);

  // The chat's chunk, fetched once the page is idle and kept as a plain component (not a lazy one, which would suspend
  // on its first render), so the hero's hand-over can render it and focus its composer inside the same click.
  const [ChatPanel, setChatPanel] = useState<ChatPanel>();
  useEffect(() => {
    let gone = false;
    const go = () => void import("./play-chat").then((m) => !gone && setChatPanel(() => m.default));
    if (near) {
      go();
      return () => void (gone = true);
    }
    const id = typeof requestIdleCallback === "function" ? requestIdleCallback(go, { timeout: 4000 }) : window.setTimeout(go, 2000);
    return () => {
      gone = true;
      if (typeof cancelIdleCallback === "function") cancelIdleCallback(id);
      else clearTimeout(id);
    };
  }, [near]);

  useEffect(() => {
    let n = 0;
    const on = (e: Event) => {
      const { text } = (e as CustomEvent<TryChatDetail>).detail;
      // Rendered now, inside the click, so the composer holds the question and has focus before the next keystroke.
      flushSync(() => {
        setAsked(true);
        setTab("chat");
        setPrefill({ text, n: ++n });
      });
      const box = ref.current?.querySelector<HTMLTextAreaElement>("[role=tabpanel] textarea");
      if (box && document.activeElement !== box) {
        box.focus({ preventScroll: true });
        box.select();
      }
      // Bring the panel's foot (the composer) into view, without pushing the tabs under the sticky header.
      const list = ref.current?.querySelector("[role=tablist]")?.getBoundingClientRect();
      const panel = ref.current?.querySelector("[role=tabpanel]")?.getBoundingClientRect();
      if (!list || !panel) return;
      const by = Math.min(list.top - HEADER, panel.bottom + GAP - window.innerHeight);
      window.scrollTo({ top: window.scrollY + by, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    window.addEventListener(TRY_CHAT_EVENT, on);
    return () => window.removeEventListener(TRY_CHAT_EVENT, on);
  }, [ref]);

  return (
    <div ref={ref}>
      <Tabs value={tab} onValueChange={(v) => setTab(v as Key)} variant="pill" className="flex flex-col gap-6">
        <TabsList aria-label="Playground" className="mx-auto max-w-full">
          {TABS.map((t) => (
            <TabsTrigger key={t.key} value={t.key} icon={t.icon} className="max-sm:h-10 max-sm:px-2.5 max-sm:[&>span:first-child]:hidden pointer-coarse:h-11">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map((t) => {
          const Panel = t.key === "chat" ? undefined : PANELS[t.key];
          return (
            <TabsContent key={t.key} value={t.key} className="rounded-[28px]">
              <div className={BEZEL_OUTER}>
                {/* The tray's rim catches a light that follows the pointer. */}
                <Spotlight size={520} />
                <div className={cn(BEZEL_INNER, "grid lg:grid-cols-[300px_minmax(0,1fr)]")}>
                  <div className="flex flex-col gap-3 border-b bg-muted/30 p-4 sm:gap-4 sm:p-6 lg:border-r lg:border-b-0">
                    <h3 className="text-[19px] font-semibold tracking-[-0.01em]">{t.title}</h3>
                    <p className="hidden text-[14px] leading-6 text-muted-foreground sm:block">{t.text}</p>
                    <p className="flex gap-2 rounded-xl bg-[color-mix(in_oklab,var(--su-accent,#7c6cff)_9%,transparent)] px-3 py-2.5 text-[13px] leading-5">
                      <span aria-hidden="true" className="text-[color-mix(in_oklab,var(--su-accent,#7c6cff)_80%,var(--foreground))]">
                        ↳
                      </span>
                      <span>
                        <span className="sr-only">Try it: </span>
                        {t.try}
                      </span>
                    </p>
                    <div className="mt-auto hidden flex-col gap-2 pt-4 lg:flex">
                      <p className="text-[12px] font-medium tracking-[0.08em] text-muted-foreground uppercase">Built from</p>
                      <ul className="flex flex-col gap-1">
                        {t.parts.map((p) => (
                          <li key={p.slug}>
                            <Link
                              href={`/docs/${p.slug}`}
                              className={cn("group/part flex items-center justify-between rounded-lg px-2 py-1.5 -mx-2 text-[13.5px] transition-colors duration-(--su-dur-fast) hover:bg-muted", FOCUS)}
                            >
                              {p.title}
                              <span aria-hidden="true" className="text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/part:translate-x-0.5">
                                →
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="h-[600px] min-w-0">{!near ? <Loading /> : Panel ? <Panel /> : ChatPanel ? <ChatPanel prefill={prefill} onPrefilled={onPrefilled} /> : <Loading />}</div>
                </div>
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
