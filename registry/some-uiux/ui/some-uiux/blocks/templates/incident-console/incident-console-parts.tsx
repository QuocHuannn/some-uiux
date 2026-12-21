"use client";
/** @registry part-of="template-incident-console" */
// Adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/incident-console/page.tsx @ a934e92.
/**
 * Pieces of the Incident Console: the severity mark, the grouped row list with arrow-key movement, the inspector with
 * its actions, timeline and update box, the resize handle, and the Declare incident form.
 */
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { ME, NEXT_LABEL, SERVICES, STATUS_LABEL, STATUS_ORDER, clockTime, initialsOf, since, type Incident, type IncidentStatus, type Severity } from "./incident-console-data";

export const STATUS_TONE: Record<IncidentStatus, BadgeTone> = { investigating: "danger", mitigated: "warning", resolved: "success" };

const SEV_DOT: Record<Severity, string> = { 1: "bg-red-500", 2: "bg-amber-500", 3: "bg-muted-foreground/60" };
const SEV_TEXT: Record<Severity, string> = { 1: "text-red-700 dark:text-red-400", 2: "text-amber-700 dark:text-amber-400", 3: "text-muted-foreground" };

/** "SEV 1" with a dot: the word carries it, the colour only helps. An open SEV 1 gets a halo so it stands out in the list. */
export function SeverityMark({ severity, halo, className }: { severity: Severity; halo?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex flex-none items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.02em] whitespace-nowrap tabular-nums", SEV_TEXT[severity], className)}>
      <span aria-hidden="true" className={cn("size-2 rounded-full", SEV_DOT[severity], halo && "shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-red-500)_22%,transparent)]")} />
      SEV {severity}
    </span>
  );
}

function Initials({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("grid size-6 flex-none place-items-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground", className)}>
      {initialsOf(name)}
    </span>
  );
}

/** Most severe first, then the most recent: the order a responder reads a group in. */
const byUrgency = (a: Incident, b: Incident) => a.severity - b.severity || Date.parse(b.startedAt) - Date.parse(a.startedAt);

/** Incidents grouped by status, most severe first, as rows. Arrow keys, Home and End move between rows; Enter opens one. */
export function IncidentRows({
  incidents,
  selectedId,
  now,
  onSelect,
  onMove,
  empty,
}: {
  incidents: Incident[];
  selectedId: string | null;
  now: number;
  onSelect: (id: string) => void;
  /** Called when the arrow keys move to a row (the inspector follows on wide screens). */
  onMove: (id: string) => void;
  empty: ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  const groupId = useId();
  const groups = STATUS_ORDER.map((status) => ({ status, items: incidents.filter((i) => i.status === status).sort(byUrgency) })).filter((g) => g.items.length > 0);
  if (groups.length === 0) return <>{empty}</>;

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const rows = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("button[data-incident]") ?? []);
    const at = rows.indexOf(document.activeElement as HTMLButtonElement);
    if (at === -1) return;
    e.preventDefault();
    const to = e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 : Math.min(rows.length - 1, Math.max(0, at + (e.key === "ArrowDown" ? 1 : -1)));
    rows[to].focus();
    onMove(rows[to].dataset.incident!);
  };

  return (
    <div ref={list} onKeyDown={onKey}>
      {groups.map((g) => (
        <section key={g.status} aria-labelledby={`${groupId}-${g.status}`}>
          <h2 id={`${groupId}-${g.status}`} className="sticky top-0 z-[1] flex items-center gap-2 border-b border-border bg-muted px-4 py-1.5 text-[12px] font-medium text-muted-foreground">
            {STATUS_LABEL[g.status]}
            <span className="tabular-nums">{g.items.length}</span>
          </h2>
          <ul>
            {g.items.map((i) => {
              const selected = i.id === selectedId;
              return (
                <li key={i.id} className="border-b border-border last:border-b-0">
                  <button
                    type="button"
                    data-incident={i.id}
                    aria-current={selected || undefined}
                    onClick={() => onSelect(i.id)}
                    className={cn(
                      "relative grid w-full grid-cols-[3.75rem_minmax(0,1fr)_auto] items-start gap-x-3 px-4 py-2.5 text-start transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/50 focus-visible:z-[1] aria-[current]:bg-muted/80",
                      "before:absolute before:inset-y-0 before:start-0 before:w-0.5 before:bg-transparent aria-[current]:before:bg-foreground",
                      focusRing,
                      "focus-visible:outline-offset-[-2px]",
                    )}
                  >
                    <SeverityMark severity={i.severity} halo={i.severity === 1 && i.status === "investigating"} className="mt-0.5" />
                    <span className="min-w-0">
                      <span className="sr-only">, </span>
                      {/* Two lines on a phone, where one line cut most titles to a few words; one line once the row is wide. */}
                      <span className="line-clamp-2 text-[13.5px] font-medium break-words text-foreground @[36rem]/ic:line-clamp-1">{i.title}</span>
                      <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
                        {i.id} · {i.service} · {i.impact}
                      </span>
                    </span>
                    <span className="flex items-center gap-2.5 pt-0.5 text-[12px] text-muted-foreground">
                      <Badge tone={STATUS_TONE[i.status]} size="sm" className="hidden @[46rem]/ic:inline-flex">
                        {STATUS_LABEL[i.status]}
                      </Badge>
                      {i.commander ? <Initials name={i.commander} className="hidden @[36rem]/ic:grid" /> : <span className="hidden text-[11.5px] @[36rem]/ic:inline">No lead</span>}
                      <span className="w-16 text-end whitespace-nowrap tabular-nums">
                        <span className="sr-only">Started </span>
                        {since(i.startedAt, now)}
                        <span className="sr-only"> ago</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The selected incident: what it is, what to do next, who leads it, and what happened. */
export function IncidentInspector({
  incident,
  now,
  onAdvance,
  onEscalate,
  onTakeCommand,
  onPost,
  headingId,
}: {
  incident: Incident;
  now: number;
  onAdvance: () => void;
  onEscalate: () => void;
  onTakeCommand: () => void;
  onPost: (text: string) => void;
  headingId?: string;
}) {
  const [draft, setDraft] = useState("");
  const noteId = useId();
  const mainAction = useRef<HTMLButtonElement>(null);
  const noteBox = useRef<HTMLTextAreaElement>(null);
  // Post update turns disabled once the draft is cleared: the box keeps focus for the next line.
  const post = () => {
    const text = draft.trim();
    if (!text) return;
    onPost(text);
    setDraft("");
    noteBox.current?.focus();
  };
  const leading = incident.commander === ME;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <SeverityMark severity={incident.severity} />
          <span className="text-[12px] text-muted-foreground tabular-nums">{incident.id}</span>
          <Badge tone={STATUS_TONE[incident.status]} size="sm" dot>
            {STATUS_LABEL[incident.status]}
          </Badge>
        </div>
        <h2 id={headingId} className="text-[17px] leading-snug font-semibold tracking-[-0.01em] text-balance break-words">
          {incident.title}
        </h2>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button ref={mainAction} size="sm" onClick={onAdvance}>
          {NEXT_LABEL[incident.status]}
        </Button>
        {/* Raising to SEV 1 disables this button and Take command removes its own: focus moves to the main action. */}
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            onEscalate();
            if (incident.severity === 2) mainAction.current?.focus();
          }}
          disabled={incident.severity === 1 || incident.status === "resolved"}
        >
          {incident.severity === 1 ? "At SEV 1" : `Raise to SEV ${incident.severity - 1}`}
        </Button>
        {!leading && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              onTakeCommand();
              mainAction.current?.focus();
            }}
            disabled={incident.status === "resolved"}
          >
            Take command
          </Button>
        )}
      </div>

      <dl className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-2 border-y border-border py-4 text-[13px]">
        <dt className="text-muted-foreground">Service</dt>
        <dd className="font-mono text-[12.5px] break-words">{incident.service}</dd>
        <dt className="text-muted-foreground">Commander</dt>
        <dd className="flex min-w-0 items-center gap-2">
          {incident.commander ? (
            <>
              <Initials name={incident.commander} />
              <span className="truncate">
                {incident.commander}
                {leading && <span className="text-muted-foreground"> (you)</span>}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">Nobody yet</span>
          )}
        </dd>
        <dt className="text-muted-foreground">Started</dt>
        <dd className="tabular-nums">
          {clockTime(incident.startedAt)} UTC <span className="text-muted-foreground">· {since(incident.startedAt, now)} ago</span>
        </dd>
        <dt className="text-muted-foreground">Impact</dt>
        <dd className="leading-relaxed break-words">{incident.impact}</dd>
      </dl>

      <section aria-labelledby={`${noteId}-tl`} className="grid gap-3">
        <h3 id={`${noteId}-tl`} className="text-[13px] font-semibold">
          Timeline
        </h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            post();
          }}
          className="grid gap-2"
        >
          <label htmlFor={noteId} className="sr-only">
            Post an update
          </label>
          <Textarea
            ref={noteBox}
            id={noteId}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                post();
              }
            }}
            minRows={2}
            placeholder="What changed? Ctrl+Enter posts"
            className="text-[13px]"
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" variant="secondary" disabled={!draft.trim()}>
              Post update
            </Button>
          </div>
        </form>
        <ol className="grid">
          {[...incident.timeline].reverse().map((t, n) => (
            <li key={`${t.at}-${n}`} className="relative grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3 pb-3 last:pb-0">
              <time dateTime={t.at} className="pt-px text-[12px] text-muted-foreground tabular-nums">
                {clockTime(t.at)}
              </time>
              <div className="min-w-0 border-s border-border ps-3">
                <p className="text-[13px] leading-relaxed break-words">{t.text}</p>
                <p className="text-[11.5px] text-muted-foreground">{t.by ?? "Monitor"}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/** The bar between the list and the inspector: drag it, or focus it and use the arrow keys. */
export function ResizeHandle({ width, min, max, onWidth, label }: { width: number; min: number; max: number; onWidth: (w: number) => void; label: string }) {
  const drag = useRef<{ x: number; w: number; dir: number } | null>(null);
  const clamp = (w: number) => Math.round(Math.min(max, Math.max(min, w)));
  const rtl = (el: Element) => getComputedStyle(el).direction === "rtl";
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 48 : 16;
        // The inspector sits at the end edge: the arrow toward it shrinks it, in either direction of text.
        const towardStart = rtl(e.currentTarget) ? "ArrowRight" : "ArrowLeft";
        const towardEnd = rtl(e.currentTarget) ? "ArrowLeft" : "ArrowRight";
        const next = e.key === towardStart ? width + step : e.key === towardEnd ? width - step : e.key === "Home" ? max : e.key === "End" ? min : null;
        if (next === null) return;
        e.preventDefault();
        onWidth(clamp(next));
      }}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, w: width, dir: rtl(e.currentTarget) ? 1 : -1 };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d) onWidth(clamp(d.w + (e.clientX - d.x) * d.dir));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      className={cn(
        "group relative z-[2] hidden w-px flex-none cursor-col-resize touch-none bg-border outline-none @[64rem]/ic:block",
        "after:absolute after:inset-y-0 after:-start-1.5 after:w-3 after:content-['']",
        "before:absolute before:inset-y-0 before:-start-px before:w-[3px] before:bg-transparent before:transition-colors before:duration-(--su-dur-fast) hover:before:bg-ring/60 focus-visible:before:bg-ring",
      )}
    />
  );
}

export interface NewIncident {
  title: string;
  service: string;
  severity: Severity;
  impact: string;
}

/** Declare incident: title, service, severity and impact, checked before it is filed. */
export function DeclareForm({ onSubmit, onCancel }: { onSubmit: (n: NewIncident) => void; onCancel: () => void }) {
  const [form, setForm] = useState<NewIncident>({ title: "", service: SERVICES[0], severity: 2, impact: "" });
  const [tried, setTried] = useState(false);
  const ids = { title: useId(), service: useId(), impact: useId() };
  const titleError = tried && !form.title.trim() ? "Say what is broken, in a few words." : undefined;
  const impactError = tried && !form.impact.trim() ? "Say who is affected, even if it is a guess." : undefined;
  const title = useRef<HTMLInputElement>(null);
  const impact = useRef<HTMLTextAreaElement>(null);
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (!form.title.trim()) return title.current?.focus();
        if (!form.impact.trim()) return impact.current?.focus();
        onSubmit({ ...form, title: form.title.trim(), impact: form.impact.trim() });
      }}
      className="grid gap-4"
    >
      <Field label="What is broken" id={ids.title} error={titleError}>
        <Input ref={title} id={ids.title} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={120} invalid={Boolean(titleError)} autoFocus placeholder="Thumbnails fail to load on Android" />
      </Field>
      <Field label="Service" id={ids.service}>
        <Select id={ids.service} value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} options={[...SERVICES]} />
      </Field>
      <div className="grid gap-1.5">
        <span className="text-[13px] font-medium">Severity</span>
        <SegmentedControl
          aria-label="Severity"
          value={String(form.severity)}
          onValueChange={(v) => setForm({ ...form, severity: Number(v) as Severity })}
          options={[
            { value: "1", label: "SEV 1" },
            { value: "2", label: "SEV 2" },
            { value: "3", label: "SEV 3" },
          ]}
        />
        <p className="text-[12px] text-muted-foreground">SEV 1 pages the whole on-call rota. You can raise it later.</p>
      </div>
      <Field label="Impact" id={ids.impact} error={impactError}>
        <Textarea ref={impact} id={ids.impact} value={form.impact} onChange={(e) => setForm({ ...form, impact: e.target.value })} minRows={3} invalid={Boolean(impactError)} placeholder="Who is affected and how badly" />
      </Field>
      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Declare</Button>
      </div>
    </form>
  );
}
