"use client";
/** @registry part-of="settings-command" */
/**
 * The settings palette. It opens from the search field: the panel sits at its full size and a clip that starts as the
 * field's box grows out to the panel's edges, so results are uncovered instead of reflowed. Combobox input over a
 * listbox with aria-activedescendant; Enter picks, Escape folds it back into the field.
 */
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { CornerDownLeft, Search } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION } from "@/lib/some-uiux/motion-utils";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { searchSettings, type SearchHit, type SettingField, type SettingValues, type SettingsGroup } from "./settings-command-data";

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const RADIUS = 14;

/** The text a setting's current value reads as in the palette. */
export function valueText(field: SettingField, value: SettingValues[string] | undefined): string {
  if (field.type === "toggle") return value ? "On" : "Off";
  if (field.type === "text") return String(value ?? "") || "Empty";
  return field.options?.find((o) => o.value === value)?.label ?? String(value ?? "");
}

function Marked({ text, marks }: { text: string; marks: [number, number][] }) {
  if (!marks.length) return <>{text}</>;
  const out: ReactNode[] = [];
  let at = 0;
  marks.forEach(([s, e], i) => {
    if (s < at) return;
    if (s > at) out.push(text.slice(at, s));
    out.push(
      <mark key={i} className="rounded-[3px] bg-transparent font-semibold text-foreground underline decoration-primary/40 decoration-2 underline-offset-2">
        {text.slice(s, e)}
      </mark>,
    );
    at = e;
  });
  out.push(text.slice(at));
  return <>{out}</>;
}

export function SettingsPalette({
  root,
  trigger,
  closing,
  fields,
  groups,
  values,
  pinned,
  onPick,
  onClose,
  onClosed,
}: {
  root: RefObject<HTMLElement | null>;
  trigger: RefObject<HTMLElement | null>;
  /** "fold": back into the field (Escape, scrim). "leave": a pick, it fades as the page scrolls to the row. */
  closing: "fold" | "leave" | null;
  fields: SettingField[];
  groups: SettingsGroup[];
  values: SettingValues;
  pinned: string[];
  onPick: (field: SettingField) => void;
  onClose: () => void;
  onClosed: () => void;
}) {
  const uid = useId();
  const panel = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const groupLabel = new Map(groups.map((g) => [g.id, g.label]));
  const hits: SearchHit[] = query.trim()
    ? searchSettings(fields, groups, query)
    : pinned.map((id) => fields.find((f) => f.id === id)).filter((f): f is SettingField => Boolean(f)).map((field) => ({ field, marks: [] }));
  const index = hits.length ? Math.min(active, hits.length - 1) : -1;

  // The clip that matches the field's box, in the panel's own coordinates.
  const fieldClip = () => {
    const p = panel.current?.getBoundingClientRect();
    const t = trigger.current?.getBoundingClientRect();
    if (!p || !t) return null;
    const top = Math.max(0, t.top - p.top);
    const left = Math.max(0, t.left - p.left);
    const right = Math.max(0, p.right - t.right);
    const bottom = Math.max(0, p.bottom - t.bottom);
    return `inset(${top}px ${right}px ${bottom}px ${left}px round 10px)`;
  };

  // Level with the field, as wide as fits (12px from the block's edges), right edge on the field's when it can be;
  // placed straight on the element before the first paint, then grown out of the field.
  useLayoutEffect(() => {
    const p = panel.current;
    const r = root.current?.getBoundingClientRect();
    const t = trigger.current?.getBoundingClientRect();
    if (!p || !r || !t) return;
    const width = Math.min(560, r.width - 24);
    p.style.width = `${width}px`;
    p.style.left = `${Math.max(12, Math.min(t.right - r.left - width, r.width - width - 12))}px`;
    p.style.top = `${Math.max(8, t.top - r.top - 4)}px`;
    p.style.visibility = "visible";
    input.current?.focus({ preventScroll: true });
    if (typeof p.animate !== "function") return;
    const from = reduceMotion() ? null : fieldClip();
    const grow = from
      ? p.animate([{ clipPath: from }, { clipPath: `inset(0px 0px 0px 0px round ${RADIUS}px)` }], { duration: MOTION.glide, easing: EASE.glide })
      : p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, easing: EASE.out });
    const dim = scrim.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, easing: EASE.out });
    return () => (grow.cancel(), dim?.cancel());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!closing) return;
    const p = panel.current;
    if (!p || typeof p.animate !== "function") return onClosed();
    const to = closing === "fold" && !reduceMotion() ? fieldClip() : null;
    scrim.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.base, easing: EASE.out, fill: "forwards" });
    const a = to
      ? p.animate([{ clipPath: `inset(0px 0px 0px 0px round ${RADIUS}px)`, opacity: 1 }, { clipPath: to, opacity: 0.4 }], { duration: MOTION.slow, easing: EASE.inOut, fill: "forwards" })
      : p.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: reduceMotion() ? "none" : "translateY(6px) scale(0.98)" }], { duration: MOTION.base, easing: EASE.out, fill: "forwards" });
    a.onfinish = () => onClosed();
    return () => void (a.onfinish = null);
  }, [closing]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the active option in view as the arrows move it, scrolling only the list (never the page around the block).
  useLayoutEffect(() => {
    const list = listRef.current;
    const opt = list?.querySelector<HTMLElement>(`[data-index="${index}"]`);
    if (!list || !opt) return;
    const top = opt.offsetTop - list.offsetTop;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (top + opt.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + opt.offsetHeight - list.clientHeight;
  }, [index]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!hits.length) return;
      setActive((index + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length);
    } else if (e.key === "Home" && hits.length) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End" && hits.length) {
      e.preventDefault();
      setActive(hits.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (index >= 0) onPick(hits[index].field);
    } else if (e.key === "Tab") {
      // The input is the only stop inside; Tab stays here rather than leaving a modal.
      e.preventDefault();
    }
  };

  return (
    <>
      <div ref={scrim} aria-hidden="true" onMouseDown={onClose} className="absolute inset-0 z-30 bg-background/55" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Search settings"
        style={{ visibility: "hidden" }}
        // Escape works from anywhere in the panel, and a click on its text keeps focus in the search input.
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }}
        onMouseDown={(e) => {
          if (!(e.target as HTMLElement).closest("input")) e.preventDefault();
        }}
        className="absolute z-40 overflow-hidden rounded-[14px] border border-border bg-popover text-popover-foreground shadow-[0_24px_60px_-24px_rgb(0_0_0/0.4)]"
      >
        <div className="flex h-11 items-center gap-2 border-b border-border px-3">
          <Search aria-hidden="true" className="size-4 flex-none text-muted-foreground" />
          <input
            ref={input}
            role="combobox"
            aria-expanded="true"
            aria-controls={`${uid}-list`}
            aria-autocomplete="list"
            aria-activedescendant={index >= 0 ? `${uid}-o${index}` : undefined}
            aria-label="Search settings"
            placeholder="Find a setting…"
            value={query}
            onChange={(e) => (setQuery(e.target.value), setActive(0))}
            onKeyDown={onKeyDown}
            className="h-full min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
          />
          <Kbd aria-hidden="true">Esc</Kbd>
        </div>
        <p aria-live="polite" className="px-3 pt-2.5 pb-1 text-[11.5px] font-medium text-muted-foreground">
          {query.trim() ? (hits.length ? `${hits.length} ${hits.length === 1 ? "match" : "matches"}` : "No matches") : hits.length ? "Often changed" : "Type to search every setting by name or a word like 2fa."}
        </p>
        <ul ref={listRef} id={`${uid}-list`} role="listbox" aria-label={query.trim() ? "Matching settings" : "Often changed"} className="max-h-[min(300px,50vh)] overflow-y-auto px-1.5 pb-1.5">
          {hits.map((h, i) => (
            <li
              key={h.field.id}
              id={`${uid}-o${i}`}
              role="option"
              aria-selected={i === index}
              data-index={i}
              onMouseMove={() => i !== index && setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onPick(h.field)}
              className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2", i === index && "bg-muted")}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px]">
                  <Marked text={h.field.label} marks={h.marks} />
                </span>
                <span className="block truncate text-[12px] text-muted-foreground">
                  {groupLabel.get(h.field.group)}
                  {h.via && h.via !== "hint" ? ` · matches “${h.via}”` : h.field.hint ? ` · ${h.field.hint}` : ""}
                </span>
              </span>
              <span className="max-w-[40%] flex-none truncate rounded-md bg-background px-1.5 py-0.5 text-[11.5px] text-muted-foreground ring-1 ring-border">{valueText(h.field, values[h.field.id])}</span>
              <CornerDownLeft aria-hidden="true" className={cn("size-3.5 flex-none text-muted-foreground", i === index ? "opacity-100" : "opacity-0")} />
            </li>
          ))}
        </ul>
        {query.trim() && !hits.length && (
          <p className="px-4 pt-1 pb-5 text-center text-[13px] text-muted-foreground">
            Nothing matches “{query.trim()}”. Try a word like reminder, 2fa or language.
          </p>
        )}
        <div aria-hidden="true" className="hidden items-center gap-3 border-t border-border px-3 py-2 text-[11.5px] text-muted-foreground @[480px]:flex">
          <span className="inline-flex items-center gap-1">
            <Kbd size="sm">↑</Kbd>
            <Kbd size="sm">↓</Kbd> browse
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd size="sm">↵</Kbd> open
          </span>
          <span className="ml-auto inline-flex items-center gap-1">
            <Kbd size="sm">Esc</Kbd> close
          </span>
        </div>
      </div>
    </>
  );
}
