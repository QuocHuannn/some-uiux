"use client";
/* Meeting Summary: the notes an assistant writes after a call. A header names the meeting, when it ran and who came;
   key points, decisions, follow-ups and open questions arrive in a short stream after a summarizing pass. Every line
   can open the transcript passage it came from, follow-ups tick off and can be turned into tasks, and the whole set
   copies as plain text. */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Avatar, AvatarGroup } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { Fold, MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { AGENT_PALETTE } from "@/lib/some-uiux/status";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";

/** The transcript passage a line was drawn from. `at` counts seconds into the call. */
export interface MeetingQuote {
  speaker: string;
  at: number;
  text: string;
}

export interface MeetingPoint {
  id: string;
  text: string;
  quote?: MeetingQuote;
}

export interface MeetingFollowUp extends MeetingPoint {
  owner?: string;
  /** Display text, already formatted ("Fri 7 Nov"). */
  due?: string;
  done?: boolean;
}

export interface MeetingNotes {
  title: string;
  /** Display text for the date and time, already formatted. */
  when: string;
  durationMinutes?: number;
  /** Transcript length, credited in the footer. */
  words?: number;
  attendees: { name: string; avatar?: string }[];
  points: MeetingPoint[];
  decisions: MeetingPoint[];
  followUps: MeetingFollowUp[];
  questions?: MeetingPoint[];
}

export interface MeetingTaskResult {
  reference?: string;
  url?: string;
}

export interface MeetingSummaryProps {
  notes?: MeetingNotes;
  /** Drive the state yourself; without it the sample plays a demo pass the first time it becomes visible, and your own notes show as they are. */
  status?: "summarizing" | "ready" | "error";
  /** Shown under the error title. */
  error?: string;
  /** Without status: play the demo pass. false shows the notes as they are. Default: true for the sample notes. */
  autoPlay?: boolean;
  /** Stream the notes in when summarizing ends. */
  stream?: boolean;
  /** Credited in the footer. null hides it. */
  model?: { name: string; mark?: ReactNode } | null;
  /** The meeting app's mark in the header. Defaults to a neutral camera glyph. */
  platform?: ReactNode;
  /** Turns a follow-up into a task. Resolve with a reference (and a url) for the chip; reject to offer Retry. Unmounting or regenerating aborts the signal. Without it your own notes have no such button; the sample invents a reference. */
  onCreateTask?: (item: MeetingFollowUp, signal: AbortSignal) => Promise<MeetingTaskResult | void>;
  /** A follow-up was ticked or unticked. The card keeps the state itself. */
  onFollowUpChange?: (item: MeetingFollowUp, done: boolean) => void;
  /** Called by the footer's rewrite button and by the error's retry; a card without status replays the demo pass as well. Without it your own notes have no rewrite button. */
  onRegenerate?: () => void;
  className?: string;
}

export const MEETING_SAMPLE: MeetingNotes = {
  title: "Riverside warehouse move, week 2",
  when: "Thu 6 Nov · 09:30–10:05",
  durationMinutes: 35,
  words: 5480,
  attendees: [{ name: "Ines Duarte" }, { name: "Kofi Mensah" }, { name: "Hana Sato" }, { name: "Lior Ben-Ami" }, { name: "Mateo Ruiz" }],
  points: [
    { id: "p1", text: "Racking for aisles A to F is up; G and H wait on a corrected floor plan from the landlord.", quote: { speaker: "Kofi Mensah", at: 192, text: "A to F are bolted down. G and H I'm leaving alone until the landlord sends the plan with the drain covers moved." } },
    { id: "p2", text: "Two forklift drivers start on the 17th, so night shifts can begin a week later than planned.", quote: { speaker: "Hana Sato", at: 700, text: "Both drivers signed. They're in from the seventeenth, which pushes nights back by a week, not two." } },
    { id: "p3", text: "Moving the cold room last keeps chilled stock out of a fridge for under an hour.", quote: { speaker: "Mateo Ruiz", at: 1145, text: "If the cold room goes last, the chilled pallets are off power for fifty minutes, tops." } },
  ],
  decisions: [
    { id: "d1", text: "Keep the old site open until 28 November as a fallback for returns.", quote: { speaker: "Ines Duarte", at: 1470, text: "Let's not close the old door yet. Returns can keep going there until the twenty-eighth." } },
    { id: "d2", text: "Pay the movers' weekend rate for the cold room day rather than split it over two days.", quote: { speaker: "Lior Ben-Ami", at: 1672, text: "One day at the weekend rate is cheaper than two days of spoiled stock risk. I'll approve it." } },
  ],
  followUps: [
    { id: "f1", text: "Chase the landlord for the revised floor plan", owner: "Ines Duarte", due: "Fri 7 Nov", quote: { speaker: "Ines Duarte", at: 320, text: "I'll ring the landlord today. If the plan isn't here by Friday we lose the racking crew." } },
    { id: "f2", text: "Book the refrigerated van for Saturday the 22nd", owner: "Mateo Ruiz", due: "Mon 10 Nov", done: true, quote: { speaker: "Mateo Ruiz", at: 1214, text: "I'll lock in the fridge van for the twenty-second before the weekend slots go." } },
    { id: "f3", text: "Send drivers the new site induction pack", owner: "Hana Sato", due: "Wed 12 Nov", quote: { speaker: "Hana Sato", at: 782, text: "They'll need the induction pack before day one. I'll get it to them midweek." } },
  ],
  questions: [{ id: "q1", text: "Who signs off the fire inspection if the safety lead is still on leave?", quote: { speaker: "Kofi Mensah", at: 1907, text: "The inspector wants a named person. If Dana's still off, who's signing?" } }],
};

const CHUNKS = [3, 5, 2, 6, 4, 3, 5, 2];
const CSS = `
.su-msum-chunk { animation: su-meeting-summary-in 180ms ease-out backwards; }
.su-msum-shimmer { background: linear-gradient(90deg, var(--muted-foreground) 0%, var(--muted-foreground) 40%, var(--foreground) 50%, var(--muted-foreground) 60%, var(--muted-foreground) 100%); background-size: 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: su-meeting-summary-shine 1.6s linear infinite; }
.su-msum-strike { background-image: linear-gradient(currentColor, currentColor); background-repeat: no-repeat; background-position: 0 58%; background-size: 0% 1px; transition: background-size 260ms cubic-bezier(0.22, 1, 0.36, 1), color 200ms ease-out; }
.su-msum-strike[data-done] { background-size: 100% 1px; }
.su-msum-tick { stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset 120ms ease-in; }
[data-done] > .su-msum-box .su-msum-tick, .su-msum-box[data-done] .su-msum-tick { stroke-dashoffset: 0; transition: stroke-dashoffset 200ms ease-out 60ms; }
@media (prefers-reduced-motion: reduce) { .su-msum-chunk, .su-msum-shimmer { animation: none; } .su-msum-shimmer { color: var(--muted-foreground); background: none; } .su-msum-strike, .su-msum-tick, [data-done] > .su-msum-box .su-msum-tick, .su-msum-box[data-done] .su-msum-tick { transition: none; } }
`;

const clock = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
};
const firstName = (name: string) => name.split(/\s+/)[0] ?? name;
const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(signal.reason);
    });
  });

const Glyph = ({ d, className }: { d: ReactNode; className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4 shrink-0", className)}>
    {d}
  </svg>
);
const CameraMark = () => (
  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-muted text-muted-foreground">
    <Glyph d={<><rect x="1.75" y="4.25" width="9" height="7.5" rx="1.75" /><path d="m10.75 7 3.5-2v6l-3.5-2" /></>} />
  </span>
);
const ICON = {
  copy: <path d="M5.5 5.5V3.75c0-.69.56-1.25 1.25-1.25h5.5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25H10.5M3.75 5.5h5.5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25h-5.5c-.69 0-1.25-.56-1.25-1.25v-5.5c0-.69.56-1.25 1.25-1.25z" />,
  check: <path d="M3.5 8.5l3 3 6-7" />,
  regen: <path d="M12.75 6A5 5 0 1 0 13 9.5M13 3v3h-3" />,
  alert: <><circle cx="8" cy="8" r="6" /><path d="M8 4.75v3.75M8 11h.01" /></>,
  task: <><rect x="2.5" y="2.5" width="11" height="11" rx="2.5" /><path d="M8 5.5v5M5.5 8h5" /></>,
  spin: <path d="M8 2.5a5.5 5.5 0 1 1-5.5 5.5" />,
  decided: <path d="M3.5 8.5l3 3 6-7" />,
  question: <><circle cx="8" cy="8" r="6" /><path d="M6.4 6.3a1.7 1.7 0 0 1 3.2.7c0 1.1-1.6 1.4-1.6 2.4M8 11.25h.01" /></>,
};

type TaskState = { state: "working" } | { state: "done"; reference: string; url?: string } | { state: "failed"; message: string };

export function MeetingSummary(props: MeetingSummaryProps) {
  // Data that comes after the sample starts afresh.
  return <MeetingSummaryView key={props.notes ? "data" : "sample"} {...props} />;
}

function MeetingSummaryView({
  notes = MEETING_SAMPLE,
  status: statusProp,
  error,
  autoPlay = notes === MEETING_SAMPLE,
  stream = true,
  model = notes === MEETING_SAMPLE ? { name: "Lumen Swift 2" } : null,
  platform,
  onCreateTask,
  onFollowUpChange,
  onRegenerate,
  className,
}: MeetingSummaryProps) {
  // Only the sample notes play a pass by themselves and invent task references.
  const sample = notes === MEETING_SAMPLE;
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const controlled = statusProp !== undefined;
  // The uncontrolled pass: waiting to be seen, summarizing, then ready.
  const [own, setOwn] = useState<"waiting" | "summarizing" | "ready">(autoPlay ? "waiting" : "ready");
  const status = controlled ? statusProp : own === "ready" ? "ready" : "summarizing";

  // Streaming: how many words are on screen (null: all of them). streamRun restarts the ticker.
  const [revealed, setRevealed] = useState<number | null>(null);
  const [streamRun, setStreamRun] = useState(0);
  const [prevStatus, setPrevStatus] = useState(status);
  if (prevStatus !== status) {
    setPrevStatus(status);
    if (controlled && prevStatus === "summarizing" && status === "ready" && stream) {
      setRevealed(0);
      setStreamRun((n) => n + 1);
    }
  }

  const sections: { key: string; title: string; items: MeetingPoint[] }[] = [
    { key: "points", title: "Key points", items: notes.points },
    { key: "decisions", title: "Decided", items: notes.decisions },
    { key: "followUps", title: "Follow-ups", items: notes.followUps },
    { key: "questions", title: "Open questions", items: notes.questions ?? [] },
  ].filter((s) => s.items.length > 0);
  const offsets = new Map<string, number>();
  let total = 0;
  for (const s of sections)
    for (const it of s.items) {
      offsets.set(it.id, total);
      total += it.text.split(" ").length;
    }

  // Without status, nothing happens until a quarter of the card is visible; then a short pass runs.
  const pass = useRef<AbortController | null>(null);
  const runPass = () => {
    pass.current?.abort();
    const ctl = new AbortController();
    pass.current = ctl;
    setOwn("summarizing");
    sleep(prefersReducedMotion() ? 500 : 1400, ctl.signal).then(
      () => {
        setOwn("ready");
        if (stream && !prefersReducedMotion()) {
          setRevealed(0);
          setStreamRun((n) => n + 1);
        }
      },
      () => {},
    );
  };
  const runPassRef = useRef(runPass);
  useEffect(() => {
    runPassRef.current = runPass;
  });
  useEffect(() => {
    if (controlled || own !== "waiting") return;
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const t = setTimeout(() => runPassRef.current(), 0);
      return () => clearTimeout(t);
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        runPassRef.current();
      }
    }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, [controlled, own]);

  // The ticker: a few words every 40ms; reduced motion shows everything at once.
  const shown = useRef(0);
  useEffect(() => {
    if (!streamRun) return;
    shown.current = 0;
    let k = 0;
    const id = setInterval(() => {
      shown.current += prefersReducedMotion() ? total : (CHUNKS[k++ % CHUNKS.length] ?? 4);
      if (shown.current >= total) {
        clearInterval(id);
        setRevealed(null);
      } else setRevealed(shown.current);
    }, 40);
    return () => clearInterval(id);
  }, [streamRun, total]);
  const streaming = status === "ready" && revealed !== null;

  // Follow-up state lives here, seeded from the notes.
  const [done, setDone] = useState<Record<string, boolean>>(() => Object.fromEntries(notes.followUps.map((f) => [f.id, !!f.done])));
  const isDone = (f: MeetingFollowUp) => done[f.id] ?? !!f.done;
  const [tasks, setTasks] = useState<Record<string, TaskState>>({});
  const taskCtl = useRef(new Map<string, AbortController>());
  const focusLink = useRef<string | null>(null);
  const [openQuote, setOpenQuote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [said, setSaid] = useState("");
  const say = (msg: string) => {
    setSaid("");
    requestAnimationFrame(() => setSaid(msg));
  };

  useEffect(() => {
    const ctls = taskCtl.current;
    return () => {
      pass.current?.abort();
      ctls.forEach((c) => c.abort());
      clearTimeout(copyTimer.current);
    };
  }, []);

  // A task button that turns into a link while focused hands focus to the link.
  useEffect(() => {
    if (!focusLink.current) return;
    const id = focusLink.current;
    focusLink.current = null;
    document.getElementById(`${uid}-task-${id}`)?.focus();
  });

  // Announce the start and the end of the pass, never every chunk (and nothing while waiting to be seen).
  const [prevAnnounce, setPrevAnnounce] = useState<string>("");
  const waiting = !controlled && own === "waiting";
  const phaseKey = waiting ? "waiting" : status === "ready" ? (streaming ? "streaming" : "ready") : status;
  if (prevAnnounce !== phaseKey) {
    setPrevAnnounce(phaseKey);
    if (phaseKey === "summarizing") setSaid(`Summarizing ${notes.title}.`);
    else if (phaseKey === "ready" && prevAnnounce && prevAnnounce !== "waiting") setSaid(total ? `Notes ready: ${notes.points.length} key points, ${notes.decisions.length} decisions, ${notes.followUps.length} follow-ups.` : "No transcript to summarize.");
    else if (phaseKey === "error") setSaid(`Couldn't write the notes. ${error ?? ""}`);
  }

  const toggleDone = (f: MeetingFollowUp) => {
    const next = !isDone(f);
    setDone((d) => ({ ...d, [f.id]: next }));
    onFollowUpChange?.(f, next);
    say(`${f.text}: ${next ? "done" : "not done"}.`);
  };

  const createTask = async (f: MeetingFollowUp, index: number) => {
    const cur = tasks[f.id];
    if (cur && cur.state !== "failed") return;
    const ctl = new AbortController();
    taskCtl.current.get(f.id)?.abort();
    taskCtl.current.set(f.id, ctl);
    setTasks((t) => ({ ...t, [f.id]: { state: "working" } }));
    say(`Creating a task for ${f.text}.`);
    try {
      const result = onCreateTask ? await onCreateTask(f, ctl.signal) : (await sleep(800, ctl.signal), { reference: `OPS-${412 + index}` });
      if (ctl.signal.aborted) return;
      const reference = (result && result.reference) || "Task";
      if (result?.url && document.activeElement?.id === `${uid}-task-${f.id}`) focusLink.current = f.id;
      setTasks((t) => ({ ...t, [f.id]: { state: "done", reference, url: result?.url } }));
      say(`Task ${reference} created${onCreateTask ? "" : ". Simulated, nothing was sent"}.`);
    } catch (err) {
      if (ctl.signal.aborted) return;
      const message = err instanceof Error && err.message ? err.message : "The task was not created.";
      setTasks((t) => ({ ...t, [f.id]: { state: "failed", message } }));
      say(`Couldn't create the task. ${message}`);
    }
  };

  const regenerate = () => {
    taskCtl.current.forEach((c) => c.abort());
    taskCtl.current.clear();
    setTasks({});
    setOpenQuote(null);
    setRevealed(null);
    onRegenerate?.();
    if (!controlled) runPass();
  };

  // Lines, checkboxes and Try again come and go with the status: focus that was on one of them moves to the card.
  const focusInBody = useRef(false);
  useEffect(() => {
    if (focusInBody.current && !root.current?.contains(document.activeElement)) root.current?.focus();
  }, [status, streaming]);

  const copy = async () => {
    const lines = [notes.title, notes.when, ""];
    for (const s of sections) {
      lines.push(s.title);
      for (const it of s.items) {
        const f = it as MeetingFollowUp;
        const extra = [f.owner, f.due].filter(Boolean).join(", ");
        lines.push(s.key === "followUps" ? `- [${isDone(f) ? "x" : " "}] ${it.text}${extra ? ` (${extra})` : ""}` : `- ${it.text}`);
      }
      lines.push("");
    }
    try {
      await writeClipboard(lines.join("\n").trim());
    } catch {
      /* blocked clipboard: still confirm the press */
    }
    setCopied(true);
    say("Notes copied.");
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1600);
  };

  // The words of one line that are on screen, with the newest chunk fading in.
  const words = (it: MeetingPoint): ReactNode => {
    if (revealed === null || status !== "ready") return it.text;
    const all = it.text.split(" ");
    const from = offsets.get(it.id) ?? 0;
    const visible = Math.max(0, Math.min(all.length, revealed - from));
    if (!visible) return null;
    const last = CHUNKS[0] ?? 4;
    const settled = Math.max(0, visible - last);
    return (
      <>
        {all.slice(0, settled).join(" ")}
        {settled > 0 && " "}
        <span key={`${revealed}`} className="su-msum-chunk">
          {all.slice(settled, visible).join(" ")}
        </span>
      </>
    );
  };
  const started = (it: MeetingPoint) => revealed === null || (offsets.get(it.id) ?? 0) < revealed;

  const quoteButton = (it: MeetingPoint) => {
    if (!it.quote) return null;
    const open = openQuote === it.id;
    return (
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${uid}-q-${it.id}`}
        aria-label={`${clock(it.quote.at)}, ${open ? "hide" : "show"} what ${it.quote.speaker} said`}
        onClick={() => setOpenQuote(open ? null : it.id)}
        className={cn(
          "-my-0.5 shrink-0 rounded-[6px] px-1.5 py-0.5 text-[12px] leading-5 tabular-nums text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
          open && "bg-muted text-foreground",
        )}
      >
        {clock(it.quote.at)}
      </button>
    );
  };
  const quoteBody = (it: MeetingPoint) =>
    it.quote && (
      <Fold open={openQuote === it.id}>
        <figure id={`${uid}-q-${it.id}`} className="mt-1.5 mb-0.5 rounded-[8px] border-l-2 border-foreground/20 bg-muted/60 px-3 py-2">
          <blockquote className="text-[13px] leading-5 text-foreground">“{it.quote.text}”</blockquote>
          <figcaption className="mt-1 text-[12px] leading-4 text-muted-foreground">
            {it.quote.speaker} at {clock(it.quote.at)}
          </figcaption>
        </figure>
      </Fold>
    );

  const openCount = notes.followUps.filter((f) => !isDone(f)).length;
  const busy = status === "summarizing";
  const titleId = `${uid}-title`;

  return (
    <article
      ref={root}
      tabIndex={-1}
      aria-labelledby={titleId}
      aria-busy={busy || streaming || undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape" && openQuote) {
          e.stopPropagation();
          const id = openQuote;
          setOpenQuote(null);
          if (document.getElementById(`${uid}-q-${id}`)?.contains(document.activeElement)) root.current?.querySelector<HTMLElement>(`[aria-controls="${uid}-q-${id}"]`)?.focus();
        }
      }}
      className={cn("@container w-full max-w-[640px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)] outline-none", className)}
    >
      <MotionStyle />
      <style href="su-meeting-summary" precedence="default">
        {CSS}
      </style>

      <header className="flex flex-wrap items-start gap-x-3 gap-y-2 border-b px-4 py-3.5 @min-[480px]:px-5">
        {platform ?? <CameraMark />}
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="truncate text-[15px] font-semibold leading-6">
            {notes.title}
          </h2>
          <p className="text-[13px] leading-5 text-muted-foreground">
            {notes.when}
            {notes.durationMinutes ? <span> · {notes.durationMinutes} min</span> : null}
          </p>
        </div>
        {notes.attendees.length > 0 && (
          <AvatarGroup max={4} size="md" label={`${notes.attendees.length} attendees`} tooltips className="basis-full pl-11 @min-[440px]:basis-auto @min-[440px]:pl-0">
            {notes.attendees.map((a, i) => (
              <Avatar key={a.name} label={a.name} src={a.avatar} initials={a.name.trim().charAt(0).toUpperCase()} hue={AGENT_PALETTE[i % AGENT_PALETTE.length]} />
            ))}
          </AvatarGroup>
        )}
      </header>

      <div
        className="px-4 py-4 @min-[480px]:px-5"
        onFocus={() => (focusInBody.current = true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focusInBody.current = false;
        }}
      >
        {status === "error" ? (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-[10px] bg-muted/50 px-4 py-4">
            <p className="flex items-center gap-1.5 text-[14px] font-medium">
              <Glyph d={ICON.alert} className="text-destructive" />
              Couldn&apos;t write the notes
            </p>
            {error && <p className="text-[13px] leading-5 text-muted-foreground">{error}</p>}
            {(onRegenerate || (sample && !controlled)) && (
              <Button size="sm" variant="secondary" onClick={regenerate}>
                Try again
              </Button>
            )}
          </div>
        ) : busy ? (
          <div className="flex flex-col gap-3" aria-hidden="true">
            <p className={cn("w-fit text-[13px] font-medium", waiting ? "text-muted-foreground" : "su-msum-shimmer")}>{notes.words ? `Summarizing ${notes.words.toLocaleString("en-US")} words…` : "Summarizing…"}</p>
            {[92, 78, 85].map((w, i) => (
              <span key={i} className="h-2.5 rounded-full bg-muted" style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : total === 0 ? (
          <div className="flex flex-col items-start gap-1 rounded-[10px] bg-muted/50 px-4 py-4">
            <p className="text-[14px] font-medium">No transcript to work from</p>
            <p className="text-[13px] leading-5 text-muted-foreground">The call was not recorded, or nobody spoke long enough for notes.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {sections.map((s) => {
              const visible = s.items.filter(started);
              if (!visible.length) return null;
              return (
                <section key={s.key} aria-labelledby={`${uid}-${s.key}`}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3">
                    <h3 id={`${uid}-${s.key}`} className="text-[13px] font-semibold">
                      {s.title}
                    </h3>
                    {s.key === "followUps" && <span className="text-[12px] text-muted-foreground">{openCount ? `${openCount} open` : "All done"}</span>}
                  </div>
                  <ul className="flex flex-col gap-1.5">
                    {visible.map((it) => {
                      if (s.key !== "followUps")
                        return (
                          <li key={it.id}>
                            <div className="flex items-start gap-2.5">
                              <span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center text-muted-foreground">
                                {s.key === "decisions" ? <Glyph d={ICON.decided} className="size-3.5" /> : s.key === "questions" ? <Glyph d={ICON.question} className="size-3.5" /> : <span className="size-1 rounded-full bg-current" />}
                              </span>
                              <p className="min-w-0 flex-1 text-[14px] leading-6">{words(it)}</p>
                              {quoteButton(it)}
                            </div>
                            <div className="pl-7.5">{quoteBody(it)}</div>
                          </li>
                        );
                      const f = it as MeetingFollowUp;
                      const on = isDone(f);
                      const task = tasks[f.id];
                      return (
                        <li key={f.id} className="py-0.5">
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={on}
                              aria-label={f.text}
                              onClick={() => toggleDone(f)}
                              className="group/box relative mt-0.5 grid size-5 shrink-0 place-items-center rounded-[6px] outline-none before:absolute before:-inset-1.5 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                            >
                              <span data-done={on || undefined} className={cn("su-msum-box grid size-4 place-items-center rounded-[4px] border transition-[background-color,border-color,scale] duration-150 group-active/box:scale-90 motion-reduce:transition-none", on ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 bg-background")}>
                                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
                                  <path className="su-msum-tick" pathLength={1} d="M3.5 8.5l3 3 6-7" />
                                </svg>
                              </span>
                            </button>
                            <div className="min-w-0 flex-1">
                              <p className="text-[14px] leading-6">
                                <span data-done={on || undefined} className={cn("su-msum-strike", on && "text-muted-foreground")}>
                                  {words(f)}
                                </span>
                              </p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] leading-5 text-muted-foreground">
                                {f.owner && (
                                  <span className="flex min-w-0 items-center gap-1.5">
                                    <Avatar label={f.owner} size="xs" decorative />
                                    <span className="truncate">
                                      <span className="sr-only">{f.owner}</span>
                                      <span className="@min-[480px]:hidden" aria-hidden="true">
                                        {firstName(f.owner)}
                                      </span>
                                      <span className="hidden @min-[480px]:inline" aria-hidden="true">
                                        {f.owner}
                                      </span>
                                    </span>
                                  </span>
                                )}
                                {f.due && <span>Due {f.due}</span>}
                              </p>
                            </div>
                            {quoteButton(f)}
                            <span className="shrink-0">
                                {task?.state === "done" && task.url ? (
                                  <a id={`${uid}-task-${f.id}`} href={task.url} target="_blank" rel="noreferrer" className="inline-flex h-7 items-center gap-1 rounded-[8px] border px-2 text-[12px] font-medium tabular-nums hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring">
                                    <Glyph d={ICON.check} className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                                    {task.reference}
                                    <span className="sr-only">, open task (new tab)</span>
                                  </a>
                                ) : (sample || onCreateTask) && (
                                  <Tooltip content={task?.state === "failed" ? task.message : task?.state === "done" ? "Task created" : "Create a task"}>
                                    <button
                                      type="button"
                                      id={`${uid}-task-${f.id}`}
                                      aria-label={task?.state === "working" ? `Creating a task for ${f.text}` : task?.state === "done" ? `Task ${task.reference} created for ${f.text}` : task?.state === "failed" ? `Retry creating a task for ${f.text}` : `Create a task for ${f.text}`}
                                      aria-disabled={task?.state === "working" || task?.state === "done" || undefined}
                                      onClick={() => void createTask(f, notes.followUps.indexOf(f))}
                                      className={cn(
                                        "inline-flex h-7 min-w-7 items-center justify-center gap-1 rounded-[8px] px-1.5 text-[12px] font-medium tabular-nums text-muted-foreground transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                                        !task && "hover:bg-muted hover:text-foreground",
                                        task?.state === "done" && "border text-foreground",
                                        task?.state === "failed" && "text-destructive hover:bg-destructive/10",
                                      )}
                                    >
                                      {task?.state === "working" ? (
                                        <Glyph d={ICON.spin} className="size-3.5 motion-safe:animate-spin" />
                                      ) : task?.state === "done" ? (
                                        <span data-su-m="pop" className="inline-flex items-center gap-1">
                                          <Glyph d={ICON.check} className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                                          {task.reference}
                                        </span>
                                      ) : task?.state === "failed" ? (
                                        <>
                                          <Glyph d={ICON.alert} className="size-3.5" />
                                          Retry
                                        </>
                                      ) : (
                                        <Glyph d={ICON.task} />
                                      )}
                                    </button>
                                  </Tooltip>
                                )}
                            </span>
                          </div>
                          <div className="pl-7.5">{quoteBody(f)}</div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <footer className="flex items-center gap-2 border-t px-4 py-2.5 @min-[480px]:px-5">
        <p className="min-w-0 flex-1 truncate text-[12px] leading-5 text-muted-foreground">
          {model ? (
            <>
              {model.mark && <span className="mr-1.5 inline-grid size-4 place-items-center align-[-3px]">{model.mark}</span>}
              Notes by {model.name}
              {notes.words ? ` from ${notes.words.toLocaleString("en-US")} words` : ""}
            </>
          ) : notes.words ? (
            `From ${notes.words.toLocaleString("en-US")} words`
          ) : null}
        </p>
        <Tooltip content={copied ? "Copied" : "Copy notes"}>
          <Button variant="ghost" size="sm" aria-label={copied ? "Copied" : "Copy notes"} aria-disabled={status !== "ready" || streaming || undefined} onClick={() => status === "ready" && !streaming && void copy()} icon={<Glyph d={copied ? ICON.check : ICON.copy} className={cn(copied && "text-emerald-600 dark:text-emerald-400")} />} className="text-muted-foreground hover:text-foreground" />
        </Tooltip>
        {(onRegenerate || (sample && !controlled)) && (
          <Tooltip content="Write the notes again">
            <Button variant="ghost" size="sm" aria-label="Regenerate notes" aria-disabled={busy || undefined} onClick={() => !busy && regenerate()} icon={<Glyph d={ICON.regen} className={cn(busy && "motion-safe:animate-spin")} />} className="text-muted-foreground hover:text-foreground" />
          </Tooltip>
        )}
      </footer>

      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
    </article>
  );
}

export default MeetingSummary;
