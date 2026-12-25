"use client";
/** @registry name="mention-input" type="ui" title="Mention input" description="A text area that suggests people, channels or anything else after @ or #: the list opens at the caret, filters as you type, Enter or Tab inserts. Mentions are tinted in the text and Backspace removes one whole." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) packages/mention/src @8385bba.
 *
 * MentionInput: a growing textarea with the combobox pattern (role combobox, aria-autocomplete list, the highlighted
 * suggestion in aria-activedescendant). Typing a trigger character at the start of a word opens a listbox anchored at that
 * character; the word after it filters the options. ArrowDown and ArrowUp move, Enter or Tab inserts `@Label `, Escape
 * closes until the caret leaves the word. Inserted and known mentions are tinted by a layer drawn behind the text (the
 * same type, padding and wrapping, kept in step with scrolling), and Backspace right after one removes it whole.
 * `onValueChange` gets the text and the mentions in it, with their positions.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/some-uiux/utils";
import { Avatar } from "../avatar";
import { fieldClass } from "../field-class";
import { GlideHighlight, useGlide } from "../menu";
import { computePosition, FLOAT_SURFACE, portalHostFor } from "../use-floating";
import { useAutosize } from "../chat-composer/use-autosize";

export interface MentionOption {
  /** Stable id, returned in the mentions. */
  value: string;
  /** What is inserted after the trigger, e.g. "Noor Haddad". */
  label: string;
  /** A second line in the list, e.g. a role or a member count. */
  description?: string;
  /** An image URL (drawn with Avatar) or any element. Without it the list shows initials. */
  avatar?: ReactNode;
  disabled?: boolean;
}

export interface MentionTrigger {
  /** One character, e.g. "@" or "#". */
  char: string;
  /** The options, or a function of the typed word that returns them (already filtered). */
  options: MentionOption[] | ((query: string) => MentionOption[]);
  /** Names the list for screen readers, e.g. "People". */
  label?: string;
  /** Shown when nothing matches. Default "No matches". */
  emptyText?: string;
  /** Draws the option avatars round (people) or square (channels). Default "circle". */
  shape?: "circle" | "square";
}

export interface Mention {
  char: string;
  value: string;
  label: string;
  /** Index of the trigger character in the text. */
  start: number;
  /** Index just after the label. */
  end: number;
}

/* ── Pure helpers (exported for tests) ── */

/**
 * The trigger the caret is in, if any: a trigger character at the start of the text or after white space, followed by the
 * word up to the caret (no white space in it).
 */
export function activeTrigger(text: string, caret: number, chars: string[]): { char: string; start: number; query: string } | null {
  for (let i = caret - 1; i >= 0; i--) {
    const c = text[i]!;
    if (/\s/.test(c)) return null;
    if (chars.includes(c) && (i === 0 || /\s/.test(text[i - 1]!))) return { char: c, start: i, query: text.slice(i + 1, caret) };
  }
  return null;
}

/** Options whose label or value starts a word with `query` (case-insensitive), label matches first. */
export function filterOptions(options: MentionOption[], query: string, limit = 8): MentionOption[] {
  const q = query.toLowerCase();
  if (!q) return options.slice(0, limit);
  const starts = (s: string) => s.toLowerCase().startsWith(q) || s.toLowerCase().split(/[\s._-]+/).some((w) => w.startsWith(q));
  return options.filter((o) => starts(o.label) || o.value.toLowerCase().startsWith(q)).slice(0, limit);
}

/** Every occurrence of the known mentions in `text`, as whole words, in order and not overlapping (longest wins). */
export function findMentions(text: string, known: { char: string; value: string; label: string }[]): Mention[] {
  const out: Mention[] = [];
  const sorted = [...known].sort((a, b) => b.label.length - a.label.length);
  for (const m of sorted) {
    const token = m.char + m.label;
    let from = 0;
    for (;;) {
      const at = text.indexOf(token, from);
      if (at < 0) break;
      const end = at + token.length;
      from = end;
      const before = at === 0 || /\s/.test(text[at - 1]!);
      const after = end === text.length || /[\s.,!?;:)]/.test(text[end]!);
      if (before && after && !out.some((o) => at < o.end && end > o.start)) out.push({ ...m, start: at, end });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

/* ── Component ── */

export interface MentionInputProps {
  /** The text. Controlled. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (text: string, mentions: Mention[]) => void;
  /** Trigger characters and their options. Default none. */
  triggers: MentionTrigger[];
  placeholder?: string;
  /** Rows before it starts to grow. Default 3. */
  minRows?: number;
  /** Rows before it scrolls. Default 8. */
  maxRows?: number;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
  name?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

type Known = { char: string; value: string; label: string };

/** A textarea that suggests mentions after a trigger character, tints them and removes each one whole. */
export function MentionInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  triggers,
  placeholder,
  minRows = 3,
  maxRows = 8,
  disabled,
  invalid,
  id,
  name,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
}: MentionInputProps) {
  const [own, setOwn] = useState(defaultValue);
  const text = valueProp ?? own;
  const area = useRef<HTMLTextAreaElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [trig, setTrig] = useState<{ char: string; start: number; query: string } | null>(null);
  // Escape closes the list until the caret leaves the word it was opened for.
  const [dismissed, setDismissed] = useState<number | null>(null);
  const [active, setActive] = useState(0);
  // Mentions inserted from function-backed triggers (static options are known up front).
  const [inserted, setInserted] = useState<Known[]>([]);
  const caret = useRef<number | null>(null);
  const auto = useId();
  const fieldId = id ?? auto;
  const listId = `${fieldId}-list`;
  const optId = (i: number) => `${fieldId}-opt-${i}`;

  const chars = triggers.map((t) => t.char);
  const known = useMemo(() => {
    const out: Known[] = [...inserted];
    for (const t of triggers) if (Array.isArray(t.options)) for (const o of t.options) out.push({ char: t.char, value: o.value, label: o.label });
    return out;
  }, [triggers, inserted]);
  const mentions = useMemo(() => findMentions(text, known), [text, known]);

  const trigger = trig ? triggers.find((t) => t.char === trig.char) : undefined;
  const options = trigger && trig ? (Array.isArray(trigger.options) ? filterOptions(trigger.options, trig.query) : trigger.options(trig.query)) : [];
  const open = !!trig && !disabled && dismissed !== trig.start;
  // The list is placed with computePosition only when the trigger, the text or the matches change, and on scroll and
  // resize, rather than after every render: this component re-renders on every keystroke and caret move.
  const triggerRef = useRef<HTMLSpanElement>(null);
  const floatingRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ x: number; y: number; maxHeight: number } | null>(null);
  // Read when the caret enters a word: the open dialog the field is in, or the page.
  const [host, setHost] = useState<HTMLElement | null>(null);
  const ready = open && place !== null;
  const placeList = useCallback(() => {
    const a = triggerRef.current;
    const f = floatingRef.current;
    if (!a || !f) return;
    const r = a.getBoundingClientRect();
    const line = parseFloat(getComputedStyle(a).lineHeight) || 20;
    const p = computePosition({ x: r.left, y: r.top, width: 0, height: Math.max(r.height, line) }, { width: f.offsetWidth, height: f.scrollHeight }, { width: window.innerWidth, height: window.innerHeight }, { side: "bottom", align: "start", offset: 6, margin: 8 });
    setPlace((prev) => (prev && prev.x === p.x && prev.y === p.y && prev.maxHeight === p.maxHeight ? prev : { x: p.x, y: p.y, maxHeight: p.maxHeight }));
  }, []);
  // A closed list forgets its place, so the next one stays hidden until it is measured.
  if (!open && place) setPlace(null);
  useLayoutEffect(() => {
    if (open) placeList();
  }, [open, text, trig?.query, options.length, placeList]);
  useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", placeList, true);
    window.addEventListener("resize", placeList);
    return () => {
      window.removeEventListener("scroll", placeList, true);
      window.removeEventListener("resize", placeList);
    };
  }, [open, placeList]);
  const hi = useGlide(list, ready && options[active] ? optId(active) : null, options.length, trig?.query);

  const setText = (next: string) => {
    if (valueProp === undefined) setOwn(next);
    onValueChange?.(next, findMentions(next, known));
  };

  /**
   * Finds the trigger at the caret. Typing (`typed`) may open the list; a caret move only keeps it open while the caret
   * stays in the same word, so arrowing past an existing mention does not pop suggestions up.
   */
  const scan = (el: HTMLTextAreaElement, typed: boolean) => {
    const at = el.selectionStart === el.selectionEnd ? el.selectionStart : -1;
    const next = at < 0 ? null : activeTrigger(el.value, at, chars);
    if (typed || !next || (trig && next.start === trig.start && next.char === trig.char)) {
      setTrig((t) => (t?.char === next?.char && t?.start === next?.start && t?.query === next?.query ? t : next));
      if (next) setHost(portalHostFor(el));
    } else if (trig) setTrig(null);
    if (!next || next.start !== dismissed) setDismissed(null);
    if (!next || next.query !== trig?.query || next.start !== trig?.start) setActive(0);
  };

  useAutosize(area, text, maxRows);

  // Place the caret after an insert or a whole-mention delete, once the new text is in the field.
  useLayoutEffect(() => {
    const el = area.current;
    if (caret.current === null || !el) return;
    el.setSelectionRange(caret.current, caret.current);
    caret.current = null;
    scan(el, false);
  });

  // Keep the tint layer the size of the text box (a scrollbar narrows it) and scrolled with it.
  useLayoutEffect(() => {
    const el = area.current;
    const l = layer.current;
    if (!el || !l) return;
    const sync = () => {
      l.style.width = `${el.clientWidth}px`;
      l.style.height = `${el.clientHeight}px`;
      l.scrollTop = el.scrollTop;
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    el.addEventListener("scroll", sync);
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", sync);
    };
  }, []);
  useEffect(() => {
    if (layer.current && area.current) layer.current.scrollTop = area.current.scrollTop;
  });

  const insert = (o: MentionOption) => {
    const el = area.current;
    if (!el || !trig || o.disabled) return;
    const end = trig.start + 1 + trig.query.length;
    const after = text.slice(end);
    const glue = after.startsWith(" ") ? "" : " ";
    const next = `${text.slice(0, trig.start)}${trig.char}${o.label}${glue}${after}`;
    if (!known.some((k) => k.char === trig.char && k.label === o.label)) setInserted((m) => [...m, { char: trig.char, value: o.value, label: o.label }]);
    caret.current = trig.start + 1 + o.label.length + 1;
    setTrig(null);
    setText(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    if (open) {
      const n = options.length;
      if (e.key === "ArrowDown" && n) {
        e.preventDefault();
        setActive((a) => (a + 1) % n);
        return;
      }
      if (e.key === "ArrowUp" && n) {
        e.preventDefault();
        setActive((a) => (a - 1 + n) % n);
        return;
      }
      if ((e.key === "Enter" || e.key === "Tab") && n && options[active] && !options[active]!.disabled && !e.shiftKey) {
        e.preventDefault();
        insert(options[active]!);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setDismissed(trig!.start);
        return;
      }
    }
    // Backspace right after a mention removes all of it.
    if (e.key === "Backspace" && el.selectionStart === el.selectionEnd) {
      const at = el.selectionStart;
      const m = mentions.find((x) => x.end === at);
      if (m) {
        e.preventDefault();
        caret.current = m.start;
        setText(text.slice(0, m.start) + text.slice(m.end));
      }
    }
  };

  // The tint layer: the same text, mentions marked, and an empty anchor for the list right after the open trigger
  // character. An empty inline adds no line break and, sitting after the character, wraps to the next line with it.
  const pieces: ReactNode[] = [];
  let at = 0;
  const anchorAt = open && trig ? trig.start + 1 : -1;
  const anchor = <span key="anchor" ref={triggerRef} />;
  const pushPlain = (from: number, to: number) => {
    if (to <= from) return;
    if (anchorAt > from && anchorAt <= to) {
      pieces.push(text.slice(from, anchorAt), anchor, text.slice(anchorAt, to));
    } else pieces.push(text.slice(from, to));
  };
  for (const m of mentions) {
    pushPlain(at, m.start);
    // The open trigger can be the start of a mention (the caret at the end of "@Ana").
    const opensHere = anchorAt === m.start + 1;
    pieces.push(
      <mark key={m.start} className="rounded-[4px] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_13%,transparent)] text-transparent [box-decoration-break:clone] dark:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_28%,transparent)]">
        {opensHere ? [text[m.start], anchor, text.slice(m.start + 1, m.end)] : text.slice(m.start, m.end)}
      </mark>,
    );
    at = m.end;
  }
  pushPlain(at, text.length);

  const box = "px-3 py-2 text-[13.5px] leading-5 whitespace-pre-wrap break-words";

  return (
    // The wrapper carries the field fill; the textarea on top is transparent so the tints behind its text show.
    <div data-slot="mention-input" className={cn("relative w-full min-w-0 rounded-[9px] bg-card dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]", className)}>
      <div aria-hidden="true" ref={layer} className={cn("pointer-events-none absolute top-0 left-0 overflow-hidden rounded-[9px] text-transparent", box)}>
        {pieces}
        {/* A trailing new line needs a character after it to take up a line, as in the textarea. */}
        {"\u200b"}
      </div>
      <textarea
        ref={area}
        id={fieldId}
        role="combobox"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && ready && options[active] ? optId(active) : undefined}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        name={name}
        value={text}
        rows={minRows}
        disabled={disabled}
        placeholder={placeholder}
        spellCheck
        onChange={(e) => {
          setText(e.target.value);
          scan(e.target, true);
        }}
        onSelect={(e) => scan(e.currentTarget, false)}
        onKeyDown={onKeyDown}
        onBlur={() => setTrig(null)}
        className={cn(fieldClass, box, "relative block resize-none bg-transparent dark:bg-transparent")}
        style={{ minHeight: `calc(${minRows} * 1.25rem + 1rem)` }}
      />
      {open &&
        host &&
        createPortal(
          <div
            ref={floatingRef}
            style={{ position: "fixed", left: place?.x ?? 0, top: place?.y ?? 0, maxHeight: place?.maxHeight, visibility: place ? undefined : "hidden" }}
            onMouseDown={(e) => e.preventDefault()}
            className={cn("z-[60] flex w-64 max-w-[calc(100vw-16px)] flex-col overflow-hidden p-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) starting:opacity-0 motion-reduce:transition-none", FLOAT_SURFACE)}
          >
            <div ref={list} id={listId} role="listbox" aria-label={trigger?.label ?? "Suggestions"} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
              <GlideHighlight hi={hi} />
              {options.length === 0 && <div className="px-2.5 py-3 text-center text-[12.5px] text-muted-foreground">{trigger?.emptyText ?? "No matches"}</div>}
              {options.map((o, i) => (
                <div
                  key={o.value}
                  id={optId(i)}
                  role="option"
                  aria-selected={i === active}
                  aria-disabled={o.disabled || undefined}
                  onPointerMove={() => !o.disabled && active !== i && setActive(i)}
                  onClick={() => insert(o)}
                  className={cn("relative flex min-h-8 items-center gap-2.5 rounded-[8px] px-2 py-1.5 leading-5 select-none", o.disabled ? "cursor-default opacity-45" : "cursor-pointer")}
                >
                  <span className="flex-none">
                    {typeof o.avatar === "string" || o.avatar === undefined ? (
                      <Avatar label={o.label} src={typeof o.avatar === "string" ? o.avatar : undefined} size="xs" shape={trigger?.shape ?? "circle"} decorative />
                    ) : (
                      o.avatar
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{o.label}</span>
                    {o.description && <span className="truncate text-[12px] leading-4 text-muted-foreground">{o.description}</span>}
                  </span>
                </div>
              ))}
            </div>
          </div>,
          host,
        )}
      <span aria-live="polite" className="sr-only">
        {open ? (options.length ? `${options.length} ${options.length === 1 ? "suggestion" : "suggestions"}` : (trigger?.emptyText ?? "No matches")) : ""}
      </span>
    </div>
  );
}
