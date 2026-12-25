"use client";
/** @registry name="smart-form-fill" type="ui" title="Smart Form Fill" description="A form that fills itself from pasted text. Paste a message or call notes, the AI reads it, and the fields fill one by one, each with how sure it is and the words it came from lit up in the text. Uncertain values wait for a Looks right or an edit before Save, and Undo fill puts the earlier values back." */

/*
 * Smart Form Fill. The text panel is a textarea until something is read, then a read view where each value's source
 * is a <mark>. `extract` gets the text and an AbortSignal (Stop, Escape, a new read or unmounting cancels it). Values
 * land in form order 110ms apart with a short tint over the field; the values from before the fill are kept for Undo.
 * Anything under `reviewBelow` asks for a check: its note shows under the field with Looks right, the field is marked
 * aria-invalid, and Save moves focus to the first one still open.
 */

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { fieldClass } from "@/components/ui/some-uiux/input";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";

export interface SmartFormFillField {
  id: string;
  label: string;
  /** "multiline" is a two-row textarea. Default "text". */
  kind?: "text" | "email" | "tel" | "multiline";
  placeholder?: string;
  /** "full" takes the whole row; default half a row on wide cards. */
  span?: "half" | "full";
  autoComplete?: string;
  required?: boolean;
}

export interface SmartFormFillValue {
  value: string;
  /** 0 to 1. */
  confidence: number;
  /** The exact words in the text it came from; they light up in the read view. */
  source?: string;
  /** Why it is uncertain, shown under a field that needs a check. */
  note?: string;
}

export type SmartFormFillResult = Record<string, SmartFormFillValue | undefined>;

export interface SmartFormFillProps {
  fields: SmartFormFillField[];
  /** Reads the text. Pass the signal on to fetch; throw an Error with a short reason to show it. */
  extract: (text: string, context: { signal: AbortSignal; fields: SmartFormFillField[] }) => Promise<SmartFormFillResult>;
  defaultValues?: Record<string, string>;
  onValuesChange?: (values: Record<string, string>) => void;
  /** Values below this confidence ask for a check before Save. Default 0.8. */
  reviewBelow?: number;
  /** Texts behind Use an example, taken in turn. */
  samples?: { label: string; text: string }[];
  /** Once half on screen for a second and untouched, reads the first sample. Stops at the first press, key or focus inside. */
  autoPlay?: boolean;
  onFill?: (result: SmartFormFillResult) => void;
  onUndo?: (restored: Record<string, string>) => void;
  /** Saves. A rejection shows its message and keeps the form. */
  onSubmit?: (values: Record<string, string>) => Promise<void> | void;
  /** Named in the status line after a read. */
  model?: { name: string; mark?: ReactNode };
  title?: ReactNode;
  description?: ReactNode;
  /** Default "Save". */
  submitLabel?: string;
  /** Announcements end with "Simulated, nothing was sent". */
  simulated?: boolean;
  className?: string;
}

type Mark = "sure" | "likely" | "check" | "confirmed" | "edited";
interface FieldInfo {
  mark: Mark;
  confidence: number;
  note?: string;
  source?: string;
}
type Phase = "idle" | "reading" | "filling" | "filled" | "failed";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Splits `text` into plain runs and the first match of each source, without overlaps, in reading order. */
export function sourceRuns(text: string, sources: { id: string; source?: string }[]): { text: string; id?: string }[] {
  const hits: { start: number; end: number; id: string }[] = [];
  for (const s of sources) {
    if (!s.source) continue;
    let from = 0;
    for (;;) {
      const at = text.indexOf(s.source, from);
      if (at < 0) break;
      const end = at + s.source.length;
      if (!hits.some((h) => at < h.end && end > h.start)) {
        hits.push({ start: at, end, id: s.id });
        break;
      }
      from = at + 1;
    }
  }
  hits.sort((a, b) => a.start - b.start);
  const out: { text: string; id?: string }[] = [];
  let at = 0;
  for (const h of hits) {
    if (h.start > at) out.push({ text: text.slice(at, h.start) });
    out.push({ text: text.slice(h.start, h.end), id: h.id });
    at = h.end;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

export function SmartFormFill({
  fields,
  extract,
  defaultValues,
  onValuesChange,
  reviewBelow = 0.8,
  samples = [],
  autoPlay = false,
  onFill,
  onUndo,
  onSubmit,
  model,
  title = "Fill from text",
  description,
  submitLabel = "Save",
  simulated = false,
  className,
}: SmartFormFillProps) {
  const uid = useId();
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(true);
  const [phase, setPhase] = useState<Phase>("idle");
  // What was typed or filled, over the default values of the fields, which can come after mount.
  const [entered, setValues] = useState<Record<string, string>>({});
  const values = useMemo(() => ({ ...Object.fromEntries(fields.map((f) => [f.id, defaultValues?.[f.id] ?? ""])), ...entered }), [fields, defaultValues, entered]);
  const [info, setInfo] = useState<Record<string, FieldInfo>>({});
  const [pulse, setPulse] = useState<Record<string, number>>({});
  const [undo, setUndo] = useState<Record<string, string> | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [active, setActive] = useState<string | null>(null);
  const [filling, setFilling] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveNote, setSaveNote] = useState<{ tone: "done" | "error"; text: string } | null>(null);
  const [live, setLive] = useState("");
  const [sampleAt, setSampleAt] = useState(0);
  const suffix = simulated ? " Simulated, nothing was sent." : "";

  const [fillTotal, setFillTotal] = useState(0);
  const [restored, setRestored] = useState(false);
  // The shortcut hint follows the platform, read after mount.
  const [mac, setMac] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- navigator is read after mount so the server render matches
    setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
  }, []);

  const root = useRef<HTMLElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const readView = useRef<HTMLDivElement>(null);
  const ctl = useRef<AbortController | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** What is left of a fill: one step per field, then the finish. Timers take them in order; a fast-forward runs them all. */
  const steps = useRef<(() => void)[]>([]);
  const touched = useRef(false);
  const quiet = useRef(false);
  const focusAfter = useRef<"read" | "area" | null>(null);
  const valuesRef = useRef(values);
  const infoRef = useRef(info);
  const latest = useRef({ extract, onFill, onValuesChange, fields, reviewBelow, suffix, model });
  useEffect(() => {
    latest.current = { extract, onFill, onValuesChange, fields, reviewBelow, suffix, model };
    valuesRef.current = values;
    infoRef.current = info;
  });

  // Every change of the values, typed or filled, after the first render.
  const reported = useRef(entered);
  useEffect(() => {
    if (reported.current === entered) return;
    reported.current = entered;
    latest.current.onValuesChange?.(valuesRef.current);
  }, [entered]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const fastForward = () => {
    clearTimers();
    const left = steps.current;
    steps.current = [];
    left.forEach((step) => step());
  };
  useEffect(
    () => () => {
      ctl.current?.abort();
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  const say = (msg: string) => {
    if (!quiet.current) setLive(msg);
  };

  // Focus that has to wait for the next render: the read view after a read, the textarea after Change text.
  useEffect(() => {
    const target = focusAfter.current;
    if (!target) return;
    focusAfter.current = null;
    (target === "read" ? readView.current : area.current)?.focus();
  });

  const read = async (source = text) => {
    const body = source.trim();
    if (!body) {
      setReadError("Paste or type some text first.");
      area.current?.focus();
      return;
    }
    ctl.current?.abort();
    clearTimers();
    steps.current = [];
    const c = new AbortController();
    ctl.current = c;
    setReadError(null);
    setSaveNote(null);
    setPhase("reading");
    say(`Reading the text${latest.current.model ? ` with ${latest.current.model.name}` : ""}.${latest.current.suffix}`);
    let result: SmartFormFillResult;
    try {
      result = await latest.current.extract(body, { signal: c.signal, fields: latest.current.fields });
    } catch (err) {
      if (c.signal.aborted) return;
      const message = err instanceof Error && err.message ? err.message : "The text could not be read.";
      setPhase("failed");
      setReadError(message);
      say(`Couldn't read the text. ${message}${latest.current.suffix}`);
      return;
    }
    if (c.signal.aborted) return;
    const { fields: fs, reviewBelow: below } = latest.current;
    const order = fs.filter((f) => result[f.id]?.value.trim());
    if (!order.length) {
      setPhase("failed");
      setReadError("Nothing in the text matched these fields.");
      say(`Nothing in the text matched these fields.${latest.current.suffix}`);
      return;
    }
    if (document.activeElement === area.current) focusAfter.current = "read";
    setEditing(false);
    setPhase("filling");
    setFillTotal(order.length);
    setErrors({});
    setRestored(false);
    setUndo({ ...valuesRef.current });
    // Values an earlier read put in and nobody typed over belong to that text: they go, so two records never mix.
    const stale = fs.filter((f) => !order.includes(f) && infoRef.current[f.id] && infoRef.current[f.id].mark !== "edited");
    if (stale.length) setValues((prev) => ({ ...prev, ...Object.fromEntries(stale.map((f) => [f.id, ""])) }));
    // Marks from an earlier read are cleared; this read's marks land with their values.
    setInfo({});
    const marks: Record<string, FieldInfo> = {};
    for (const f of order) {
      const r = result[f.id]!;
      marks[f.id] = { confidence: r.confidence, note: r.note, source: r.source, mark: r.confidence < below ? "check" : r.confidence >= 0.9 ? "sure" : "likely" };
    }
    const toCheck = order.filter((f) => marks[f.id].mark === "check");
    const land = (f: SmartFormFillField) => {
      const v = result[f.id]!.value.trim();
      setValues((prev) => ({ ...prev, [f.id]: v }));
      setInfo((prev) => ({ ...prev, [f.id]: marks[f.id] }));
      setPulse((prev) => ({ ...prev, [f.id]: (prev[f.id] ?? 0) + 1 }));
      setFilling(f.id);
    };
    const finish = () => {
      setFilling(null);
      setPhase("filled");
      say(`Filled ${plural(order.length, "field", "fields")}.${toCheck.length ? ` Check ${toCheck.map((f) => f.label).join(" and ")}.` : ""}${latest.current.suffix}`);
      latest.current.onFill?.(result);
    };
    steps.current = [...order.map((f) => () => land(f)), finish];
    if (prefersReducedMotion()) return fastForward();
    steps.current.forEach((_, i) =>
      timers.current.push(
        setTimeout(() => steps.current.shift()?.(), i < order.length ? 110 * i : 110 * order.length + 60),
      ),
    );
  };

  const stop = () => {
    if (phase === "reading") {
      ctl.current?.abort();
      setPhase("idle");
      say("Stopped reading. Nothing changed.");
    } else if (phase === "filling") fastForward();
  };

  // Autoplay: read the first sample once the card is in view, unless someone touched it first.
  const readRef = useRef(read);
  useEffect(() => {
    readRef.current = read;
  });
  const firstSample = samples[0]?.text;
  useEffect(() => {
    const el = root.current;
    if (!autoPlay || !firstSample || !el || typeof IntersectionObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        clearTimeout(timer);
        if (!e.isIntersecting || touched.current) return;
        timer = setTimeout(() => {
          if (touched.current) return;
          io.disconnect();
          quiet.current = true;
          setText(firstSample);
          setSampleAt(1);
          void readRef.current(firstSample);
        }, 1000);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, [autoPlay, firstSample]);

  // A press, key or focus inside ends the script: a read in flight stops, a fill lands at once.
  const touch = () => {
    if (touched.current) return;
    touched.current = true;
    if (!quiet.current) return;
    quiet.current = false;
    if (phase === "reading") {
      ctl.current?.abort();
      setPhase("idle");
    } else if (phase === "filling") fastForward();
  };

  const useSample = () => {
    if (!samples.length) return;
    const sample = samples[sampleAt % samples.length];
    setSampleAt((n) => n + 1);
    setText(sample.text);
    setEditing(true);
    setReadError(null);
    focusAfter.current = "area";
    say(`${sample.label} pasted. Press Fill fields to read it.`);
  };

  const changeText = () => {
    setEditing(true);
    focusAfter.current = "area";
  };

  const doUndo = () => {
    if (!undo) return;
    // A read still in flight would fill over the restored values.
    ctl.current?.abort();
    clearTimers();
    steps.current = [];
    setValues(undo);
    setInfo({});
    setErrors({});
    setFilling(null);
    setPhase("idle");
    setRestored(true);
    setSaveNote(null);
    onUndo?.(undo);
    setUndo(null);
    say("Put back the values from before the fill.");
  };

  const edit = (id: string, v: string) => {
    setValues((prev) => ({ ...prev, [id]: v }));
    setInfo((prev) => (prev[id] && prev[id].mark !== "edited" ? { ...prev, [id]: { ...prev[id], mark: "edited" } } : prev));
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: "" }));
    setSaveNote(null);
    setRestored(false);
  };

  const confirm = (f: SmartFormFillField) => {
    setInfo((prev) => ({ ...prev, [f.id]: { ...prev[f.id], mark: "confirmed" } }));
    const left = fields.filter((x) => x.id !== f.id && info[x.id]?.mark === "check").length;
    say(`${f.label} confirmed.${left ? ` ${plural(left, "field", "fields")} left to check.` : " Nothing left to check."}`);
    // The button leaves with the note; focus goes back to the field it confirmed.
    document.getElementById(`${uid}-${f.id}`)?.focus();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (phase === "filling") fastForward();
    const nextErrors: Record<string, string> = {};
    for (const f of fields) {
      const v = values[f.id]?.trim() ?? "";
      if (f.required && !v) nextErrors[f.id] = `Add ${f.label.toLowerCase()}.`;
      else if (f.kind === "email" && v && !EMAIL.test(v)) nextErrors[f.id] = "That does not look like an email address.";
    }
    const open = fields.filter((f) => info[f.id]?.mark === "check");
    setErrors(nextErrors);
    const first = fields.find((f) => nextErrors[f.id] || info[f.id]?.mark === "check");
    if (first) {
      const n = Object.keys(nextErrors).length;
      const parts = [n ? `${plural(n, "field needs", "fields need")} fixing` : "", open.length ? `${plural(open.length, "value", "values")} to check` : ""].filter(Boolean);
      setSaveNote({ tone: "error", text: `Not saved: ${parts.join(", ")}` });
      say(`Not saved: ${parts.join(", ")}.`);
      document.getElementById(`${uid}-${first.id}`)?.focus();
      return;
    }
    setSaving(true);
    setSaveNote(null);
    try {
      await onSubmit?.(values);
      setSaveNote({ tone: "done", text: "Saved" });
      setUndo(null);
      say(`Saved.${suffix}`);
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : "Saving failed.";
      setSaveNote({ tone: "error", text: message });
      say(`Not saved. ${message}`);
    } finally {
      setSaving(false);
    }
  };

  const onAreaKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void read();
    }
  };
  const onRootKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && (phase === "reading" || phase === "filling")) {
      e.preventDefault();
      stop();
    }
  };

  const busy = phase === "reading";
  const filledCount = fields.filter((f) => info[f.id]).length;
  const checks = fields.filter((f) => info[f.id]?.mark === "check");
  const runs = !editing ? sourceRuns(text, fields.map((f) => ({ id: f.id, source: info[f.id]?.source }))) : [];
  const status: { tone: "busy" | "done" | "warn" | "error" | "idle"; text: string } = saveNote
    ? { tone: saveNote.tone === "done" ? "done" : "error", text: saveNote.text }
    : phase === "reading"
      ? { tone: "busy", text: model ? `${model.name} is reading` : "Reading" }
      : phase === "filling"
        ? { tone: "busy", text: `Filling ${filledCount} of ${fillTotal}` }
        : phase === "failed"
          ? { tone: "error", text: readError ?? "Couldn't read the text." }
          : filledCount
            ? checks.length
              ? { tone: "warn", text: `${plural(filledCount, "field", "fields")} filled · ${checks.length} to check` }
              : { tone: "done", text: `${plural(filledCount, "field", "fields")} filled · all checked` }
            : { tone: "idle", text: restored ? "The values from before are back" : "Paste text to fill the form" };

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-title`}
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
      onFocusCapture={touch}
      onKeyDown={onRootKey}
      className={cn("@container w-full max-w-[820px] rounded-[16px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <header className="px-4 pt-4 @min-[480px]:px-5 @min-[480px]:pt-5">
        <h3 id={`${uid}-title`} className="text-[16px] font-semibold leading-snug tracking-tight">
          {title}
        </h3>
        {description && <p className="mt-1 max-w-[60ch] text-pretty text-[13px] leading-5 text-muted-foreground">{description}</p>}
      </header>

      <form noValidate onSubmit={submit} aria-labelledby={`${uid}-title`} aria-busy={busy || phase === "filling" || undefined}>
        <div className="grid gap-5 px-4 pb-4 pt-4 @min-[720px]:grid-cols-[minmax(0,1fr)_minmax(0,300px)] @min-[480px]:px-5">
          {/* Source panel: first on phones, beside the form on wide cards. */}
          <div className="min-w-0 @min-[720px]:order-2">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor={`${uid}-text`} id={`${uid}-text-label`} className="text-[13px] font-medium">
                Text to read
              </label>
              {samples.length > 0 && (
                <Button variant="quiet" size="xs" onClick={useSample} disabled={busy}>
                  Use an example
                </Button>
              )}
            </div>
            <div
              data-invalid={(readError && phase !== "failed") || undefined}
              className="mt-1.5 overflow-hidden rounded-[10px] bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_2px_rgb(0_0_0/0.04)] transition-[box-shadow] duration-150 focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)] data-[invalid]:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)] dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]"
            >
              {editing ? (
                <textarea
                  ref={area}
                  id={`${uid}-text`}
                  value={text}
                  rows={7}
                  spellCheck={false}
                  placeholder="Paste a message, an email or your call notes"
                  aria-describedby={readError && phase !== "failed" ? `${uid}-text-error` : `${uid}-text-hint`}
                  aria-invalid={readError && phase !== "failed" ? true : undefined}
                  onChange={(e) => {
                    setText(e.target.value);
                    if (readError) setReadError(null);
                  }}
                  onKeyDown={onAreaKey}
                  onPaste={(e) => {
                    if (busy) return;
                    const pasted = e.clipboardData.getData("text");
                    if (!pasted.trim()) return;
                    e.preventDefault();
                    const el = e.currentTarget;
                    const next = el.value.slice(0, el.selectionStart) + pasted + el.value.slice(el.selectionEnd);
                    setText(next);
                    void read(next);
                  }}
                  readOnly={busy}
                  className={cn("block min-h-[150px] w-full resize-y bg-transparent px-3 py-2.5 text-[13.5px] leading-[1.55] outline-none placeholder:text-muted-foreground", busy && "text-muted-foreground")}
                />
              ) : (
                <div
                  ref={readView}
                  id={`${uid}-text`}
                  role="region"
                  aria-labelledby={`${uid}-text-label`}
                  tabIndex={0}
                  className="max-h-[270px] min-h-[150px] overflow-auto whitespace-pre-wrap break-words px-3 py-2.5 text-[13.5px] leading-[1.55] outline-none"
                >
                  {runs.map((r, i) =>
                    r.id ? (
                      <mark
                        key={i}
                        data-active={active === r.id || filling === r.id || undefined}
                        onPointerEnter={() => setActive(r.id!)}
                        onPointerLeave={() => setActive((a) => (a === r.id ? null : a))}
                        className="rounded-[3px] bg-primary/[0.07] px-0.5 text-inherit shadow-[inset_0_-1.5px_0_color-mix(in_srgb,var(--primary)_45%,transparent)] transition-colors duration-150 data-[active]:bg-primary/20 dark:bg-primary/15 dark:data-[active]:bg-primary/35"
                      >
                        {r.text}
                      </mark>
                    ) : (
                      <span key={i}>{r.text}</span>
                    ),
                  )}
                </div>
              )}
            </div>
            <div className="mt-2 flex min-h-8 items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-[12px] text-muted-foreground" id={`${uid}-text-hint`}>
                  {busy ? (
                    <ShimmerText text="Reading…" />
                  ) : editing ? (
                    <span className="inline-flex items-center gap-1">
                      <Kbd size="sm">{mac ? "⌘" : "Ctrl"}</Kbd>
                      <Kbd size="sm">↵</Kbd>
                      <span className="ms-0.5">or paste to fill</span>
                    </span>
                  ) : (
                    `Hover a highlight to find its field`
                  )}
                </span>
                <Button
                  size="sm"
                  variant={editing && !busy ? "primary" : "secondary"}
                  onClick={busy ? stop : editing ? () => void read() : changeText}
                  aria-keyshortcuts={busy ? "Escape" : editing ? "Control+Enter Meta+Enter" : undefined}
                >
                  <Reserve values={["Fill fields", "Stop", "Change text"]} current={busy ? "Stop" : editing ? "Fill fields" : "Change text"} />
                </Button>
              </div>
            {readError && phase !== "failed" && (
              <p id={`${uid}-text-error`} className="mt-1.5 text-[12.5px] text-red-600 dark:text-red-400">
                {readError}
              </p>
            )}
          </div>

          {/* The form. */}
          <div className="grid min-w-0 grid-cols-1 gap-x-3 gap-y-3.5 self-start @min-[440px]:grid-cols-2 @min-[720px]:order-1">
            {fields.map((f) => {
              const id = `${uid}-${f.id}`;
              const fi = info[f.id];
              const needsCheck = fi?.mark === "check";
              const err = errors[f.id];
              const describedBy = [fi ? `${id}-conf` : "", needsCheck && fi?.note ? `${id}-note` : "", err ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
              const Control = f.kind === "multiline" ? "textarea" : "input";
              return (
                <div
                  key={f.id}
                  className={cn("min-w-0", (f.span === "full" || f.kind === "multiline") && "@min-[440px]:col-span-2")}
                  onPointerEnter={() => fi?.source && setActive(f.id)}
                  onPointerLeave={() => setActive((a) => (a === f.id ? null : a))}
                >
                  <div className="flex min-h-5 items-center justify-between gap-2">
                    <label htmlFor={id} className="truncate text-[13px] font-medium">
                      {f.label}
                      {f.required && (
                        <span aria-hidden="true" className="ms-0.5 text-red-600 dark:text-red-400">
                          *
                        </span>
                      )}
                    </label>
                    {fi && <Confidence id={`${id}-conf`} info={fi} />}
                  </div>
                  <div className="relative mt-1.5">
                    <Control
                      id={id}
                      name={f.id}
                      type={f.kind === "email" ? "email" : f.kind === "tel" ? "tel" : f.kind === "multiline" ? undefined : "text"}
                      rows={f.kind === "multiline" ? 2 : undefined}
                      autoComplete={f.autoComplete}
                      placeholder={f.placeholder}
                      value={values[f.id] ?? ""}
                      required={f.required}
                      aria-required={f.required || undefined}
                      aria-invalid={needsCheck || !!err || undefined}
                      aria-describedby={describedBy}
                      onChange={(e) => edit(f.id, e.target.value)}
                      onFocus={() => fi?.source && setActive(f.id)}
                      onBlur={() => setActive((a) => (a === f.id ? null : a))}
                      className={cn(
                        fieldClass,
                        f.kind === "multiline" ? "block min-h-[60px] resize-y px-3 py-2 leading-[1.45]" : "h-9 px-3 pointer-coarse:h-10",
                        needsCheck && !err && "shadow-[0_0_0_1px_rgb(217_119_6/0.7),0_0_0_4px_rgb(217_119_6/0.12)] aria-invalid:shadow-[0_0_0_1px_rgb(217_119_6/0.7),0_0_0_4px_rgb(217_119_6/0.12)] aria-invalid:focus-visible:shadow-[0_0_0_1.5px_rgb(217_119_6/0.95),0_0_0_4px_rgb(217_119_6/0.25)]",
                      )}
                    />
                    {pulse[f.id] ? <span key={pulse[f.id]} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[9px] bg-primary/15 opacity-0 animate-[su-smart-form-fill-pulse_900ms_ease-out_both] motion-reduce:animate-none" /> : null}
                  </div>
                  {needsCheck && (
                    <p className="mt-1.5 text-[12px] leading-[1.5] text-amber-700 dark:text-amber-400">
                      <span id={`${id}-note`}>{fi?.note ?? "Not sure about this one."}</span>{" "}
                      <button
                        type="button"
                        onClick={() => confirm(f)}
                        aria-label={`${f.label} looks right`}
                        className={cn("whitespace-nowrap rounded-[4px] font-medium text-foreground underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground pointer-coarse:py-1", focusRing)}
                      >
                        Looks right
                      </button>
                    </p>
                  )}
                  {err && (
                    <p id={`${id}-err`} className="mt-1.5 text-[12px] text-red-600 dark:text-red-400">
                      {err}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <footer className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border px-4 py-3 @min-[480px]:px-5">
          <p className="flex min-w-0 flex-1 basis-[220px] items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <StatusGlyph tone={status.tone} mark={model?.mark} />
            <SwapText value={status.text} className={cn("min-w-0 truncate", status.tone === "error" && "text-red-600 dark:text-red-400", status.tone === "warn" && "text-amber-700 dark:text-amber-400")}>
              {status.text}
            </SwapText>
          </p>
          <div className="ms-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={undo ? doUndo : undefined} aria-disabled={!undo || undefined} className={cn(!undo && "opacity-50")} icon={<UndoGlyph />}>
              Undo fill
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              {submitLabel}
            </Button>
          </div>
        </footer>
      </form>
      <p className="sr-only" role="status" aria-live="polite">
        {live}
      </p>
    </section>
  );
}

function Confidence({ id, info }: { id: string; info: FieldInfo }) {
  const pct = `${Math.round(info.confidence * 100)}%`;
  const view: Record<Mark, { dot: string; text: string; words: string }> = {
    sure: { dot: "bg-emerald-500", text: "text-muted-foreground", words: "Sure" },
    likely: { dot: "bg-sky-500", text: "text-muted-foreground", words: "Likely" },
    check: { dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-400", words: "Check" },
    confirmed: { dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400", words: "Confirmed" },
    edited: { dot: "bg-muted-foreground", text: "text-muted-foreground", words: "Edited" },
  };
  const v = view[info.mark];
  return (
    <span id={id} className={cn("inline-flex shrink-0 items-center gap-1.5 text-[11.5px] tabular-nums", v.text)}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", v.dot)} />
      <SwapText value={info.mark}>
        {v.words}
        {info.mark !== "edited" && info.mark !== "confirmed" && <span className="text-muted-foreground"> · {pct}</span>}
        <span className="sr-only">{info.mark === "edited" ? ", typed by you" : `, filled by AI, ${pct} sure`}</span>
      </SwapText>
    </span>
  );
}

function StatusGlyph({ tone, mark }: { tone: "busy" | "done" | "warn" | "error" | "idle"; mark?: ReactNode }) {
  const cls = "inline-flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-3.5";
  if (tone === "done")
    return (
      <span aria-hidden="true" className={cn(cls, "text-emerald-700 dark:text-emerald-400")}>
        <svg {...stroke}>
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      </span>
    );
  if (tone === "warn" || tone === "error")
    return (
      <span aria-hidden="true" className={cn(cls, tone === "warn" ? "text-amber-700 dark:text-amber-400" : "text-red-600 dark:text-red-400")}>
        <svg {...stroke}>
          <circle cx="8" cy="8" r="6.25" />
          <path d="M8 4.8v3.6M8 11h.01" />
        </svg>
      </span>
    );
  return (
    <span aria-hidden="true" className={cn(cls, "text-primary", tone === "busy" && "animate-[su-smart-form-fill-breathe_1.2s_ease-in-out_infinite] motion-reduce:animate-none")}>
      {mark ?? (
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 1.5c.4 3.3 1.6 5.6 6.5 6.5-4.9.9-6.1 3.2-6.5 6.5-.4-3.3-1.6-5.6-6.5-6.5 4.9-.9 6.1-3.2 6.5-6.5z" />
        </svg>
      )}
    </span>
  );
}

/** Reserves the width of the longest label so the button never moves under the pointer. */
function Reserve({ values, current }: { values: string[]; current: string }) {
  return (
    <span className="inline-grid text-start">
      {values.map((v) => (
        <span key={v} aria-hidden="true" className="invisible [grid-area:1/1]">
          {v}
        </span>
      ))}
      <span className="[grid-area:1/1]">{current}</span>
    </span>
  );
}

const stroke = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function UndoGlyph() {
  return (
    <svg {...stroke}>
      <path d="M5.5 3.5L2.5 6.5l3 3" />
      <path d="M2.5 6.5h7a4 4 0 0 1 0 8H7" />
    </svg>
  );
}

export default SmartFormFill;
