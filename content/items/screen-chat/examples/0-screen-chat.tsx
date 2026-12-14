"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import type { ThinkingStep } from "@/components/ui/some-uiux/thinking-state/thinking-state";
import type { AnswerSource } from "@/components/ui/some-uiux/ai-answer/ai-answer";
import { ScreenChat, type ChatAssistantMessage, type ChatConversationItem, type ChatMessage, type ModelOption } from "@/components/ui/some-uiux/screen-chat/screen-chat";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Chat App";

// The letter is drawn by CSS, not page text, so it is not read into the name of the chip that shows it.
const Mono = ({ letter, bg }: { letter: string; bg: string }) => (
  <span aria-hidden="true" data-letter={letter} className="grid size-full place-items-center rounded-[3px] text-[9px] leading-none font-semibold text-white before:content-[attr(data-letter)]" style={{ background: bg }} />
);

const MODELS: ModelOption[] = [
  { id: "atlas-max-5", name: "Atlas Max 5", provider: "Atlas Labs", icon: <Mono letter="A" bg="#4f46e5" />, detail: "Most capable, for long tasks", context: "200k", speed: "Deep thinking", level: 1, capabilities: ["Tools", "Vision", "Reasoning"] },
  { id: "atlas-5", name: "Atlas 5", provider: "Atlas Labs", icon: <Mono letter="A" bg="#4f46e5" />, detail: "Balanced default", context: "200k", speed: "Balanced", level: 2, capabilities: ["Tools", "Vision", "Reasoning"], default: true },
  { id: "atlas-mini-5", name: "Atlas Mini 5", provider: "Atlas Labs", icon: <Mono letter="A" bg="#4f46e5" />, detail: "Fast answers", context: "200k", speed: "Fast", level: 3, capabilities: ["Tools", "Vision"] },
  { id: "nova-5", name: "Nova 5", provider: "Nova AI", icon: <Mono letter="N" bg="#18181b" />, detail: "General purpose", context: "400k", speed: "Balanced", level: 2, capabilities: ["Tools", "Vision", "Reasoning"] },
];

const SOURCES: AnswerSource[] = [
  { title: "Tooling budget: Q4 shortlist", site: "Pagebook", icon: <Mono letter="P" bg="#4f46e5" />, excerpt: "Budget cap is $9 per seat per month. Shortlist: Tasklane and Ticketry." },
  { title: "Tasklane pricing", site: "tasklane.example.com", icon: <Mono letter="T" bg="#0f766e" />, excerpt: "Basic is $8 per seat per month, billed yearly." },
  { title: "#eng-tools: what the team uses", site: "Huddle", icon: <Mono letter="H" bg="#7c3aed" />, excerpt: "Issues, cycles and the Forge sync, every day." },
  { title: "Ticketry pricing: Standard and Premium", site: "ticketry.example.com", icon: <Mono letter="K" bg="#c2410c" />, excerpt: "Standard is $7.75 per seat. Workflows need setting up first." },
];

const ANSWER = `**Tasklane** is the better fit for 40 people: it covers what the team uses every day and stays under the $9 cap [1, 3].

- **Cost:** Basic is $8 per seat, about $3,840 a year; Ticketry Standard is $7.75, about $3,720 [2, 4].
- **Fit:** issues, cycles and the Forge sync are what people asked for in #eng-tools [3].
- **Setup:** Tasklane works out of the box; Ticketry needs workflows set up first [4].

Pick Ticketry only if you need its admin controls or already run its other tools.`;

const REASONING = "The budget caps tools at $9 per seat, so both fit. What decides it is daily use: the team asked for cycles and the Forge sync. Ticketry is cheaper per seat but needs more setup.";
const FIRST = "Compare Tasklane and Ticketry for a 40-person team";

const web = (host: string, title: string) => ({ title, url: `https://${host}` });
const STEPS: Omit<ThinkingStep, "status">[] = [
  { id: "t1", kind: "think", title: "Planning the comparison" },
  { id: "t2", kind: "search", title: "Searching pricing pages", sources: [web("tasklane.example.com", "Tasklane pricing"), web("ticketry.example.com", "Ticketry pricing")] },
  { id: "t3", kind: "read", title: "Reading the Q4 tooling budget", sources: [{ title: "Tooling budget: Q4 shortlist", icon: <Mono letter="P" bg="#4f46e5" /> }] },
  { id: "t4", kind: "tool", tool: "Huddle", title: "Checking #eng-tools for what people use" },
];

const done = (n: number): ThinkingStep[] => STEPS.slice(0, n).map((s, i) => ({ ...s, status: i < n - 1 ? "done" : "running" }));
const finished = (): ThinkingStep[] => STEPS.map((s) => ({ ...s, status: "done" }));

const finalAnswer = (id: string): ChatAssistantMessage => ({
  id,
  role: "assistant",
  status: "done",
  text: ANSWER,
  sources: SOURCES,
  thinking: { steps: finished(), status: "done", elapsed: 6, reasoning: REASONING },
  suggestions: ["Draft the announcement for #eng", "What would migration take?"],
  meta: "Answered in 5.8s",
});

const H = 3_600_000;
const D = 24 * H;
const seedList = (now: number): ChatConversationItem[] => [
  { id: "c1", title: "Compare Tasklane and Ticketry for a...", updatedAt: now - H },
  { id: "c2", title: "Q4 OKR draft review", updatedAt: now - D - H },
  { id: "c3", title: "Standup notes for Monday", updatedAt: now - 3 * D },
  { id: "c4", title: "Why is the orders query slow?", updatedAt: now - 4 * D },
  { id: "c5", title: "Interview loop for platform eng", updatedAt: now - 6 * D },
  { id: "c6", title: "Names for the agent inbox", updatedAt: now - 9 * D },
];

const earlier = (id: string, text: string): ChatMessage[] => [
  { id: `${id}-u`, role: "user", text },
  { id: `${id}-a`, role: "assistant", status: "done", text: "That is in the archive of this demo: send a new message to see a live turn.", meta: "Answered in 2.1s" },
];

type Frame = "desktop" | "phone";
let uid = 0;

function Demo({ frame }: { frame: Frame }) {
  // The chats are dated back from now, so the list is filled after mount and the server render matches.
  const [list, setList] = useState<ChatConversationItem[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setList(seedList(Date.now())), []);
  const [activeId, setActiveId] = useState<string | null>("c1");
  const [threads, setThreads] = useState<Record<string, ChatMessage[]>>(() => ({
    c1: [{ id: "u1", role: "user", text: FIRST }, finalAnswer("a1")],
    c2: earlier("c2", "Q4 OKR draft review"),
    c3: earlier("c3", "Standup notes for Monday"),
    c4: earlier("c4", "Why is the orders query slow?"),
    c5: earlier("c5", "Interview loop for platform eng"),
    c6: earlier("c6", "Names for the agent inbox"),
  }));
  const [model, setModel] = useState("atlas-5");
  const [running, setRunning] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const patch = useCallback((conv: string, id: string, fn: (m: ChatAssistantMessage) => ChatAssistantMessage) => {
    setThreads((t) => ({ ...t, [conv]: (t[conv] ?? []).map((m) => (m.id === id && m.role === "assistant" ? fn(m) : m)) }));
  }, []);

  /** One turn: thinking steps arrive one by one, then the answer streams in. */
  const run = useCallback(
    (conv: string, text: string, opts: { reset?: boolean; permission?: boolean } = {}) => {
      clear();
      const aid = `a${++uid}`;
      const start = Date.now();
      const user: ChatMessage = { id: `u${aid}`, role: "user", text };
      const bot: ChatAssistantMessage = { id: aid, role: "assistant", status: "thinking", text: "", thinking: { steps: [], status: "thinking", startedAt: start } };
      setThreads((t) => ({ ...t, [conv]: [...(opts.reset ? [] : (t[conv] ?? [])), user, bot] }));
      setRunning(conv);
      const at = (s: number, fn: () => void) => timers.current.push(setTimeout(fn, s * 1000));
      const think = (n: number, extra?: Partial<ChatAssistantMessage["thinking"] & object>) =>
        patch(conv, aid, (m) => ({ ...m, thinking: { ...m.thinking!, steps: done(n), reasoning: n >= 3 ? REASONING : undefined, ...extra } }));
      const isFirst = !opts.permission;
      // The first turn thinks quickly so the answer is already streaming when the preview settles.
      const t = isFirst ? 0.2 : 1;
      at(0.1, () => think(1));
      at(0.1 + t, () => think(2));
      at(0.1 + 2 * t, () => think(3));
      if (opts.permission) {
        at(2.6, () =>
          patch(conv, aid, (m) => ({
            ...m,
            permission: { title: "Read the Q4 tooling budget?", tool: "Pagebook", description: "The agent wants to open a page in your Pagebook workspace.", detail: "pagebook.pages.read(“Tooling budget: Q4 shortlist”)" },
          })),
        );
      }
      if (isFirst) {
        at(0.7, () => think(4));
        at(0.9, () => {
          setRunning(null);
          patch(conv, aid, (m) => ({
            ...m,
            status: "streaming",
            text: ANSWER,
            sources: SOURCES,
            thinking: { ...m.thinking!, steps: finished(), status: "done", elapsed: 6 },
          }));
        });
        at(7, () => {
          patch(conv, aid, () => finalAnswer(aid));
        });
      }
    },
    [patch],
  );

  const send = (text: string) => {
    const conv = activeId && threads[activeId] ? activeId : `n${++uid}`;
    if (conv !== activeId) {
      setList((l) => [{ id: conv, title: text.length > 34 ? `${text.slice(0, 33)}...` : text, updatedAt: Date.now() }, ...l]);
      setActiveId(conv);
    }
    run(conv, text, { permission: true });
  };

  const decide = (conv: string, id: string, decision: "allow" | "deny", scope: "once" | "chat") => {
    patch(conv, id, (m) => ({ ...m, permission: m.permission && { ...m.permission, decision, scope } }));
    const at = (s: number, fn: () => void) => timers.current.push(setTimeout(fn, s * 1000));
    if (decision === "deny") {
      patch(conv, id, (m) => ({ ...m, thinking: m.thinking && { ...m.thinking, status: "stopped" }, status: "done", text: "Understood: I did not open the page. Tell me what to use instead and I will continue.", meta: undefined }));
      setRunning(null);
      return;
    }
    patch(conv, id, (m) => ({ ...m, thinking: { ...m.thinking!, steps: done(4) } }));
    at(1.2, () =>
      patch(conv, id, (m) => ({
        ...m,
        status: "streaming",
        text: ANSWER,
        sources: SOURCES,
        thinking: { ...m.thinking!, steps: finished(), status: "done", elapsed: 5 },
      })),
    );
    at(3.2, () => {
      patch(conv, id, (m) => ({ ...finalAnswer(id), permission: m.permission, thinking: { ...finalAnswer(id).thinking!, elapsed: 5 } }));
      setRunning(null);
    });
  };

  const stop = () => {
    clear();
    if (running)
      setThreads((t) => ({
        ...t,
        [running]: (t[running] ?? []).map((m) => (m.role === "assistant" && (m.status === "thinking" || m.status === "streaming") ? { ...m, status: "stopped", thinking: m.thinking && { ...m.thinking, status: "stopped" } } : m)),
      }));
    setRunning(null);
  };

  // A fresh mount replays the first turn, so the preview opens mid-run like a live product.
  useEffect(() => {
    // The simulation starts on mount, like a live product.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    run("c1", FIRST, { reset: true });
    return clear;
  }, [run]);

  const messages = (activeId && threads[activeId]) || [];

  return (
    <div className="mx-auto w-full" style={{ maxWidth: frame === "phone" ? 390 : undefined, padding: "4px 1px 5px" }}>
      <ScreenChat
        height={frame === "phone" ? 640 : 720}
        conversations={list}
        activeId={activeId}
        onSelectConversation={(id) => {
          stop();
          setActiveId(id);
        }}
        onNewChat={() => {
          stop();
          setActiveId(null);
        }}
        onHome={() => {
          stop();
          setActiveId(null);
        }}
        onRenameConversation={(id, t) => setList((l) => l.map((c) => (c.id === id ? { ...c, title: t } : c)))}
        onDeleteConversation={(id) => setList((l) => l.filter((c) => c.id !== id))}
        messages={messages}
        busy={running !== null && running === activeId}
        onSend={(m) => send(m.text)}
        onStop={stop}
        onPermission={(id, d, s) => activeId && decide(activeId, id, d, s)}
        onRegenerate={() => {
          const lastUser = [...messages].reverse().find((m) => m.role === "user");
          if (activeId && lastUser) {
            setThreads((t) => ({ ...t, [activeId]: (t[activeId] ?? []).slice(0, -2) }));
            run(activeId, lastUser.text, { permission: true });
          }
        }}
        models={MODELS}
        model={model}
        onModelChange={setModel}
        suggestions={[
          { title: "Compare two tools", description: "Pricing, fit and setup side by side.", prompt: FIRST },
          { title: "Summarise last week", description: "From notes and #eng-tools." },
          { title: "Draft a release note", description: "From the merged pull requests." },
          { title: "Explain a slow query", description: "Paste the SQL and the plan." },
        ]}
        brand={
          <span className="flex items-center gap-2 text-[14px] font-medium">
            <span className="grid size-5 place-items-center rounded-[6px] bg-foreground text-[11px] font-semibold text-background">A</span>
            Acme Assistant
          </span>
        }
        sidebarFooter={
          <span className="flex items-center gap-2 text-[13px]">
            <span className="grid size-6 place-items-center rounded-full bg-muted text-[10px] font-medium text-muted-foreground">JD</span>
            Jordan&apos;s workspace
            <span className="ml-auto text-[12.5px] text-muted-foreground">Pro</span>
          </span>
        }
      />
    </div>
  );
}

export default function ScreenChatExample() {
  const [frame, setFrame] = useState<Frame>("desktop");
  const [full, setFull] = useState(false);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && !document.querySelector("dialog[open]") && setFull(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [full]);

  const demo = <Demo key={run} frame={full ? "desktop" : frame} />;

  return (
    <>
      {full ? (
        createPortal(
          <div className="fixed inset-0 z-[60] flex flex-col bg-background">
            <div className="flex h-11 flex-none items-center justify-between border-b px-4 text-[13px]">
              <span>Chat app · full-width preview</span>
              <Button variant="secondary" size="sm" onClick={() => setFull(false)}>
                Exit full width
              </Button>
            </div>
            <div className="min-h-0 flex-1 p-3 [&>div]:h-full [&>div>div]:!h-full">{demo}</div>
          </div>,
          document.body,
        )
      ) : (
        demo
      )}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Frame">
            <SegmentedControl
              aria-label="Frame"
              size="sm"
              value={frame}
              onValueChange={(v) => setFrame(v as Frame)}
              options={[
                { value: "desktop", label: "Desktop" },
                { value: "phone", label: "Phone (390px)" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setFull(true)}>
            Full width
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
