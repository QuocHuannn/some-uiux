"use client";
/**
 * SettingsCommand: a settings screen for products with many options. Every group sits on one scrolling page with a
 * section nav whose highlight follows the scroll, a search field that opens out into a palette and takes you straight to a
 * setting (the row washes twice when you land), and a bar that grows in from a dot to count unsaved changes and save
 * or discard them. One schema drives the nav, the rows and the search.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { Check, CircleAlert, Search } from "lucide-react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, useIndicator } from "@/lib/some-uiux/motion";
import { EASE, MOTION } from "@/lib/some-uiux/motion-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Switch } from "@/components/ui/some-uiux/switch";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { SettingsPalette } from "./settings-command-palette";
import {
  SAMPLE_FIELDS,
  SAMPLE_GROUPS,
  SAMPLE_PINNED,
  SAMPLE_VALUES,
  changedFields,
  validationErrors,
  type SettingField,
  type SettingValue,
  type SettingValues,
  type SettingsGroup,
} from "./settings-command-data";

export * from "./settings-command-data";
export { valueText } from "./settings-command-palette";

export interface SettingsCommandProps {
  /** Groups in page order. */
  groups?: SettingsGroup[];
  /** Every setting, each pointing at its group. */
  fields?: SettingField[];
  /** Saved values by field id; edits are compared with these. */
  saved?: SettingValues;
  /** Field ids the palette suggests while the search is still empty. */
  pinned?: string[];
  /** Saves the draft with the ids that changed. Reject to keep the bar with your message and Try again. Left out, saving is simulated. */
  onSave?: (values: SettingValues, changed: string[]) => Promise<void> | void;
  /** Every edit, with the whole draft. */
  onDraftChange?: (values: SettingValues) => void;
  /** Heading beside the search field. Default "Settings". */
  heading?: string;
  /** Applied to the root, which is 620px tall by default; set a height to fit your page. */
  className?: string;
}

type Bar = "hidden" | "dirty" | "saving" | "saved" | "error";

/** The control a row hands focus to: its switch, the chosen segment, its select or its text field (not a hidden form input). */
function controlOf(row: HTMLElement | null | undefined): HTMLElement | null {
  if (!row) return null;
  return (
    row.querySelector<HTMLElement>('[role="switch"]') ??
    row.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') ??
    row.querySelector<HTMLElement>("select") ??
    row.querySelector<HTMLElement>('input:not([type="hidden"]):not([hidden])')
  );
}

const subscribeNone = () => () => {};
const shortcutLabel = () => (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K");

const NO_VALUES: SettingValues = {};

export function SettingsCommand(props: SettingsCommandProps) {
  // The sample settings show when no data is given. Fields without groups make their own from the group ids.
  const data = orSample(props, { groups: SAMPLE_GROUPS, fields: SAMPLE_FIELDS, saved: SAMPLE_VALUES, pinned: SAMPLE_PINNED });
  return <SettingsCommandView key={data === props ? "data" : "sample"} data={data} />;
}

function SettingsCommandView({ data }: { data: SettingsCommandProps }) {
  const {
    fields = NONE,
    groups = fields.length ? [...new Set(fields.map((f) => f.group))].map((id): SettingsGroup => ({ id, label: id })) : NONE,
    saved: savedProp = NO_VALUES,
    pinned = NONE,
    onSave,
    onDraftChange,
    heading = "Settings",
    className,
  } = data;
  // Ids are scoped per instance: a docs page shows several of these at once.
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const shortcut = useSyncExternalStore(subscribeNone, shortcutLabel, () => "⌘K");

  const [saved, setSaved] = useState<SettingValues>(savedProp);
  const [draft, setDraft] = useState<SettingValues>(savedProp);
  // Saved values that come after mount, or change outside, show up under the edits made here.
  const savedKey = JSON.stringify(savedProp);
  const [seenKey, setSeenKey] = useState(savedKey);
  if (seenKey !== savedKey) {
    setSeenKey(savedKey);
    setSaved(savedProp);
    setDraft({ ...savedProp, ...Object.fromEntries(changedFields(fields, draft, saved).map((id) => [id, draft[id]])) });
  }
  const [touched, setTouched] = useState<Record<string, true>>({});
  const [tried, setTried] = useState(false);
  const [palette, setPalette] = useState<"closed" | "open" | "fold" | "leave">("closed");
  const [at, setSection] = useState("");
  const section = (groups.find((g) => g.id === at) ?? groups[0])?.id ?? "";
  const [bar, setBar] = useState<Bar>("hidden");
  const [barError, setBarError] = useState("");
  const [announce, setAnnounce] = useState("");
  // A new bar after "All changes saved" starts fresh (it grows in again) instead of finishing the old one's exit.
  const [barRun, setBarRun] = useState(0);
  const alive = useRef(true);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    alive.current = true;
    const pending = timers.current;
    return () => {
      alive.current = false;
      pending.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const changed = changedFields(fields, draft, saved);
  const errors = validationErrors(fields, draft);
  const shownErrors = Object.fromEntries(Object.entries(errors).filter(([id]) => tried || touched[id]));
  const editedGroups = new Set(changed.map((id) => fields.find((f) => f.id === id)?.group));
  const barShown = bar !== "hidden" || changed.length > 0;
  const barState: Bar = bar === "hidden" && changed.length > 0 ? "dirty" : bar;

  /* ── Editing ── */

  const edit = (id: string, value: SettingValue) => {
    const next = { ...draft, [id]: value };
    setDraft(next);
    setTouched((t) => (t[id] ? t : { ...t, [id]: true }));
    if (bar === "saved") setBarRun((n) => n + 1);
    if (bar === "saved" || bar === "error") setBar("hidden");
    onDraftChange?.(next);
  };

  /* ── Landing on a row ── */

  const land = (id: string, message?: string) => {
    const row = scroller.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"]`);
    if (!row) return;
    const field = fields.find((f) => f.id === id);
    if (field) setSection(field.group);
    holdSpy();
    // Scroll only the settings page, never the document around the block.
    const sc = scroller.current;
    if (sc) {
      const r = row.getBoundingClientRect();
      const top = sc.scrollTop + (r.top - sc.getBoundingClientRect().top) - (sc.clientHeight - r.height) / 2;
      sc.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
    }
    controlOf(row)?.focus({ preventScroll: true });
    if (typeof row.animate === "function") {
      const wash = "color-mix(in srgb, var(--primary) 12%, transparent)";
      row.animate(
        reduced
          ? [{ backgroundColor: "transparent" }, { backgroundColor: wash }, { backgroundColor: "transparent" }]
          : [{ backgroundColor: "transparent" }, { backgroundColor: wash, offset: 0.22 }, { backgroundColor: "transparent", offset: 0.5 }, { backgroundColor: wash, offset: 0.72 }, { backgroundColor: "transparent" }],
        { duration: reduced ? 600 : 1300, delay: reduced ? 0 : 160, easing: "ease-in-out" },
      );
    }
    if (message) setAnnounce(message);
  };

  /* ── Scroll spy and nav highlight ── */

  // After a jump the highlight stays on the group jumped to, however long the scroll takes and wherever the row ends
  // up (a centred row's own heading can sit below the top edge). The spy takes over again at the next scroll the
  // person makes themselves: wheel, touch, a key or the scrollbar.
  const spyHeld = useRef(false);
  const holdSpy = () => void (spyHeld.current = true);
  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    const release = () => void (spyHeld.current = false);
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    events.forEach((ev) => sc.addEventListener(ev, release, { passive: true }));
    return () => events.forEach((ev) => sc.removeEventListener(ev, release));
  }, []);
  const spyFrame = useRef(0);
  const onScroll = () => {
    if (spyFrame.current) return;
    spyFrame.current = requestAnimationFrame(() => {
      spyFrame.current = 0;
      const sc = scroller.current;
      if (!sc || spyHeld.current) return;
      const atEnd = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4;
      const heads = [...sc.querySelectorAll<HTMLElement>("[data-group]")];
      const edge = sc.getBoundingClientRect().top + 32;
      let current = heads[0]?.dataset.group ?? "";
      for (const h of heads) if (h.getBoundingClientRect().top <= edge) current = h.dataset.group ?? current;
      if (atEnd && heads.length) current = heads[heads.length - 1].dataset.group ?? current;
      setSection(current);
    });
  };
  useEffect(() => () => cancelAnimationFrame(spyFrame.current), []);

  const { ref: indicatorRef, place: placeIndicator } = useIndicator<HTMLSpanElement>();
  const placed = useRef(false);
  useLayoutEffect(() => {
    const place = (instant: boolean) => {
      const btn = nav.current?.querySelector<HTMLElement>(`[data-nav="${CSS.escape(section)}"]`);
      if (!btn) return;
      placeIndicator({ x: btn.offsetLeft, y: btn.offsetTop, w: btn.offsetWidth, h: btn.offsetHeight }, instant);
      // In the narrow row of tabs, keep the current one in view without moving the page.
      const row = nav.current;
      if (row && row.scrollWidth > row.clientWidth) {
        const left = btn.offsetLeft - (row.clientWidth - btn.offsetWidth) / 2;
        row.scrollTo({ left, behavior: instant || reduced ? "auto" : "smooth" });
      }
    };
    place(!placed.current);
    placed.current = true;
    const n = nav.current;
    if (!n || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => place(true));
    ro.observe(n);
    return () => ro.disconnect();
  }, [section, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  const goGroup = (id: string) => {
    const head = scroller.current?.querySelector<HTMLElement>(`[data-group="${CSS.escape(id)}"]`);
    const sc = scroller.current;
    if (!head || !sc) return;
    setSection(id);
    holdSpy();
    sc.scrollTo({ top: sc.scrollTop + head.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8, behavior: reduced ? "auto" : "smooth" });
  };

  /* ── Palette ── */

  const openPalette = () => setPalette((p) => (p === "closed" ? "open" : p));
  const picked = useRef<string | null>(null);
  const onPick = (field: SettingField) => {
    picked.current = field.id;
    setPalette("leave");
    // Scroll as the palette fades so the move reads as one.
    requestAnimationFrame(() => land(field.id, `${field.label}. ${groups.find((g) => g.id === field.group)?.label ?? ""}.`));
  };
  // Where focus goes once the palette is gone: the search field after Escape, the chosen setting after a pick. It runs
  // after the commit that lifts `inert` from the page; the close itself ends in an animation callback, outside React.
  const focusAfter = useRef<string | null>(null);
  const onPaletteClosed = () => {
    focusAfter.current = palette === "fold" ? "@trigger" : picked.current;
    picked.current = null;
    setPalette("closed");
  };
  useEffect(() => {
    const goal = focusAfter.current;
    if (palette !== "closed" || !goal) return;
    focusAfter.current = null;
    if (goal === "@trigger") trigger.current?.focus({ preventScroll: true });
    else controlOf(scroller.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(goal)}"]`))?.focus({ preventScroll: true });
  }, [palette]);

  const onRootKey = (e: KeyboardEvent<HTMLElement>) => {
    if (palette !== "closed") return;
    const t = e.target as HTMLElement;
    const typing = t.closest("input, textarea, select, [contenteditable=true]");
    if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      openPalette();
    } else if (e.key === "/" && !typing) {
      e.preventDefault();
      openPalette();
    }
  };

  /* ── Save bar ── */

  const discard = () => {
    // A save in flight owns the draft; discarding now would come back as a reversed diff when it resolves.
    if (barState === "saving") return;
    const keep = document.activeElement && root.current?.querySelector("[data-bar]")?.contains(document.activeElement);
    setDraft(saved);
    setTouched({});
    setTried(false);
    setBar("hidden");
    setAnnounce(`${changed.length} ${changed.length === 1 ? "change" : "changes"} discarded.`);
    // The bar leaves with its buttons; focus moves to the settings page, the next stable place.
    if (keep) scroller.current?.focus({ preventScroll: true });
    onDraftChange?.(saved);
  };

  const save = async () => {
    if (barState === "saving") return;
    const bad = fields.find((f) => errors[f.id]);
    if (bad) {
      setTried(true);
      const n = Object.keys(errors).length;
      land(bad.id, `Fix ${n} ${n === 1 ? "setting" : "settings"} before saving. ${bad.label}: ${errors[bad.id]}`);
      return;
    }
    if (!changed.length) return;
    setBar("saving");
    const ids = changed;
    const values = draft;
    try {
      if (onSave) await onSave(values, ids);
      else await new Promise<void>((r) => timers.current.push(window.setTimeout(r, 750)));
      if (!alive.current) return;
      setSaved(values);
      setTouched({});
      setTried(false);
      setBar("saved");
      setAnnounce(onSave ? `${ids.length} ${ids.length === 1 ? "setting" : "settings"} saved.` : "Simulated: nothing was saved.");
      if (root.current?.querySelector("[data-bar]")?.contains(document.activeElement)) scroller.current?.focus({ preventScroll: true });
    } catch (e) {
      if (!alive.current) return;
      const message = e instanceof Error && e.message ? e.message : "Could not save. Try again.";
      setBarError(message);
      setBar("error");
      setAnnounce(message);
    }
  };

  return (
    <section
      ref={root}
      aria-label={heading}
      onKeyDown={onRootKey}
      className={cn("@container relative flex h-[620px] w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm", className)}
    >
      <MotionStyle />
      <div className="flex min-h-0 flex-1 flex-col" inert={palette !== "closed" || undefined}>
        {/* Header */}
        <div className="flex flex-none items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="max-w-[60%] flex-none truncate text-[15px] font-semibold">{heading}</h2>
          <button
            ref={trigger}
            type="button"
            onClick={openPalette}
            aria-haspopup="dialog"
            aria-keyshortcuts="Meta+K Control+K /"
            className={cn(
              "flex h-8 w-full max-w-[240px] min-w-0 items-center gap-2 rounded-[9px] border border-border bg-background px-2.5 text-left text-[13px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:border-foreground/25",
              focusRing,
            )}
          >
            <Search aria-hidden="true" className="size-3.5 flex-none" />
            <span className="min-w-0 flex-1 truncate">Find a setting</span>
            <Kbd size="sm" aria-hidden="true" className="hidden @[400px]:inline-flex">
              {shortcut}
            </Kbd>
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col @[720px]:flex-row">
          {/* Section nav: a row of tabs when narrow, a column from 720px. */}
          <nav aria-label="Setting groups" className="flex-none border-b border-border @[720px]:w-48 @[720px]:border-r @[720px]:border-b-0">
            <div ref={nav} className="relative flex gap-1 overflow-x-auto py-2 pr-8 pl-3 [mask-image:linear-gradient(to_right,#000_calc(100%-32px),transparent)] [scrollbar-width:none] @[720px]:flex-col @[720px]:overflow-visible @[720px]:px-3 @[720px]:py-3 @[720px]:[mask-image:none]">
              <span ref={indicatorRef} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 rounded-lg bg-muted" />
              {groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  data-nav={g.id}
                  onClick={() => goGroup(g.id)}
                  aria-current={section === g.id ? "true" : undefined}
                  className={cn(
                    "relative flex flex-none items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                    section === g.id ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                    focusRing,
                  )}
                >
                  {g.label}
                  {editedGroups.has(g.id) && (
                    <>
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
                      <span className="sr-only">, edited</span>
                    </>
                  )}
                </button>
              ))}
            </div>
          </nav>

          {/* The page */}
          <div ref={scroller} tabIndex={-1} aria-label={`${heading} page`} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto outline-none">
            <div className="px-3 pt-2 pb-24 @[480px]:px-4">
              {fields.length === 0 && <p className="px-2 py-6 text-[13px] text-muted-foreground @[480px]:px-3">No settings yet.</p>}
              {groups.map((g) => (
                <section key={g.id} aria-labelledby={`${uid}-grp-${g.id}`} className="pt-4 first:pt-2">
                  <div data-group={g.id} className="px-2 @[480px]:px-3">
                    <h3 id={`${uid}-grp-${g.id}`} className="text-[14px] font-semibold">
                      {g.label}
                    </h3>
                    {g.description && <p className="text-[12.5px] text-muted-foreground">{g.description}</p>}
                  </div>
                  <div className="mt-2 divide-y divide-border">
                    {fields
                      .filter((f) => f.group === g.id)
                      .map((f) => (
                        <Row key={f.id} uid={uid} field={f} value={draft[f.id]} edited={changed.includes(f.id)} error={shownErrors[f.id]} onChange={(v) => edit(f.id, v)} />
                      ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>

        {barShown && (
          <SaveBar
            key={barRun}
            state={barState}
            count={changed.length}
            invalid={Object.keys(errors).length}
            error={barError}
            reduced={reduced}
            onSave={() => void save()}
            onDiscard={discard}
            onGone={() => setBar("hidden")}
          />
        )}
      </div>

      {palette !== "closed" && (
        <SettingsPalette
          root={root}
          trigger={trigger}
          closing={palette === "fold" || palette === "leave" ? palette : null}
          fields={fields}
          groups={groups}
          values={draft}
          pinned={pinned}
          onPick={onPick}
          onClose={() => setPalette((p) => (p === "open" ? "fold" : p))}
          onClosed={onPaletteClosed}
        />
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </section>
  );
}

function Row({ uid, field, value, edited, error, onChange }: { uid: string; field: SettingField; value: SettingValue | undefined; edited: boolean; error?: string; onChange: (v: SettingValue) => void }) {
  const id = `${uid}-set-${field.id}`;
  const described = error ? `${id}-error` : field.hint ? `${id}-hint` : undefined;
  const inline = field.type === "toggle";
  return (
    <div data-row={field.id} className={cn("grid gap-2 rounded-lg px-2 py-3 @[480px]:px-3", inline ? "grid-cols-[minmax(0,1fr)_auto] items-center" : "@[480px]:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] @[480px]:items-center")}>
      <div className="min-w-0">
        <label htmlFor={field.type === "choice" || field.type === "toggle" ? undefined : id} id={`${id}-label`} className="flex items-center gap-1.5 text-[13.5px] font-medium">
          {field.label}
          {edited && (
            <>
              <span aria-hidden="true" className="size-1.5 flex-none rounded-full bg-primary" />
              <span className="sr-only">, edited</span>
            </>
          )}
        </label>
        {field.hint && !error && (
          <p id={`${id}-hint`} className="text-[12.5px] text-muted-foreground">
            {field.hint}
          </p>
        )}
        {error && (
          <p id={`${id}-error`} className="flex items-center gap-1 text-[12.5px] text-red-600 dark:text-red-400">
            <CircleAlert aria-hidden="true" className="size-3.5 flex-none" />
            {error}
          </p>
        )}
      </div>
      <div className={cn("min-w-0", !inline && "@[480px]:justify-self-end @[480px]:w-full")}>
        {field.type === "toggle" && <Switch id={id} checked={Boolean(value)} onCheckedChange={onChange} aria-label={field.label} />}
        {field.type === "choice" && (
          <div className="flex @[480px]:justify-end">
            <SegmentedControl aria-label={field.label} size="sm" value={String(value ?? "")} onValueChange={onChange} options={field.options ?? []} className="w-full @[480px]:w-auto" />
          </div>
        )}
        {field.type === "menu" && <Select id={id} size="sm" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} options={field.options ?? []} aria-describedby={described} className="w-full" />}
        {field.type === "text" && (
          <Input
            id={id}
            size="sm"
            value={String(value ?? "")}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            prefix={field.prefix}
            invalid={Boolean(error)}
            aria-describedby={described}
            className="w-full"
          />
        )}
      </div>
    </div>
  );
}

function SaveBar({
  state,
  count,
  invalid,
  error,
  reduced,
  onSave,
  onDiscard,
  onGone,
}: {
  state: Bar;
  count: number;
  invalid: number;
  error: string;
  reduced: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onGone: () => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  // Grows out of a small dot; the words arrive once it is wide enough.
  useLayoutEffect(() => {
    const b = el.current;
    if (!b || reduced || typeof b.animate !== "function") return;
    const a = b.animate([{ transform: "scale(0.18, 0.7)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: MOTION.pop, easing: EASE.pop });
    const f = inner.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, delay: 140, easing: EASE.out, fill: "backwards" });
    return () => (a.cancel(), f?.cancel());
  }, [reduced]);
  // Shrinks away a moment after "All changes saved".
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (state !== "saved") return;
    const t = window.setTimeout(() => setLeaving(true), 1150);
    return () => window.clearTimeout(t);
  }, [state]);
  useLayoutEffect(() => {
    if (!leaving) return;
    const b = el.current;
    if (!b || reduced || typeof b.animate !== "function") return onGone();
    const a = b.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(0.6, 0.8)", opacity: 0 }], { duration: MOTION.slow, easing: EASE.out, fill: "forwards" });
    a.onfinish = () => onGone();
    return () => void (a.onfinish = null);
  }, [leaving]); // eslint-disable-line react-hooks/exhaustive-deps

  const busy = state === "saving";
  return (
    <div data-bar className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
      <div ref={el} className="pointer-events-auto w-full max-w-[460px] rounded-full border border-border bg-popover text-popover-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.35)]">
        <div ref={inner} className="flex min-h-11 items-center gap-2 py-1.5 pr-1.5 pl-4">
          <p className={cn("min-w-0 flex-1 truncate text-[13px]", state === "error" ? "text-red-600 dark:text-red-400" : state === "saved" ? "text-emerald-700 dark:text-emerald-400" : "")}>
            {state === "saved" ? (
              <span className="inline-flex items-center gap-1.5">
                <Check aria-hidden="true" className="size-4" />
                All changes saved
              </span>
            ) : state === "error" ? (
              error
            ) : (
              <span className="inline-flex items-baseline gap-1">
                <Odometer value={count} className="font-semibold" />
                {count === 1 ? "change not saved" : "changes not saved"}
                {invalid > 0 && <span className="text-red-600 dark:text-red-400">, {invalid} to fix</span>}
              </span>
            )}
          </p>
          {state !== "saved" && (
            <>
              <Button variant="ghost" size="sm" onClick={onDiscard} aria-disabled={busy || undefined} className="rounded-full aria-disabled:pointer-events-none aria-disabled:opacity-50">
                Discard
              </Button>
              <Button size="sm" loading={busy} onClick={onSave} className="rounded-full">
                {state === "error" ? "Try again" : "Save"}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
