"use client";
/** @registry name="button-group" type="ui" title="Button Group" description="Related actions joined into one surface with hairline dividers: one soft highlight glides between segments under the pointer, the pressed segment answers in place, a label can change (Share to Copied) without resizing, an attached chevron opens more actions, and labels fold into their icons when the row runs out of room." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/button-group/button-group.tsx via https://uiarc.dev/r/button-group.json (fetched 2026-12-15).

/**
 * ButtonGroup: a role="group" of actions sharing one border and radius, separated by hairlines. A single highlight
 * sits under the segment the pointer is on (gliding between segments on the indicator spring), under the pressed one
 * on touch, under the open menu's chevron, or under keyboard focus (landing at once); the dividers beside it step
 * aside so it reads as one shape. Tab visits every segment; arrows along the orientation, Home and End move too.
 * A segment's `reserve` labels are laid out invisibly in the same cell, so "Share" can answer "Copied" with a
 * crossfade and nothing moves; a label change right after a press is announced. Disabled segments stay focusable
 * (aria-disabled). With `menu`, a trailing chevron opens the kit Menu. Horizontal rows that overflow their container
 * drop the labels of segments with an icon (the label becomes the name and a tooltip) and bring them back once there is
 * room. Reduced motion: the highlight jumps, labels swap at once.
 */

import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactElement, type ReactNode, type Ref } from "react";
import { cn, localRect } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, useIndicator } from "@/lib/some-uiux/motion";
import { Dropdown, type DropdownItem, type DropdownSection } from "../dropdown";
import { Tooltip } from "../tooltip";

export type ButtonGroupVariant = "outline" | "solid";
export type ButtonGroupSize = "sm" | "md";
export type ButtonGroupOrientation = "horizontal" | "vertical";

export interface ButtonGroupItem {
  /** Stable key. */
  id: string;
  /** Visible text and the accessible name. Changing it crossfades in place. */
  label: string;
  /** Every other label this segment can show, e.g. ["Copied"]; the segment keeps the widest width. */
  reserve?: string[];
  icon?: ReactNode;
  /** Only the icon; the label names it and shows in a tooltip. */
  iconOnly?: boolean;
  /** Visible content instead of the label, e.g. a live value ("100%"). The label stays the accessible name. */
  content?: ReactNode;
  onSelect?: () => void;
  /** Render the segment as a link. */
  href?: string;
  disabled?: boolean;
}

export interface ButtonGroupMenu {
  /** Names the chevron and its tooltip, e.g. "More actions". */
  label: string;
  items: DropdownItem[] | DropdownSection[];
  onSelect?: (item: DropdownItem) => void;
}

export interface ButtonGroupProps {
  items: ButtonGroupItem[];
  /** A trailing chevron segment that opens these rows in a Menu. */
  menu?: ButtonGroupMenu;
  /** Names the group, e.g. "Document actions". */
  label: string;
  /** "outline": a card chip with a hairline ring. "solid": the primary fill, for the main actions of a view. Default "outline". */
  variant?: ButtonGroupVariant;
  /** 28px or 32px high (36 / 40 on touch screens). Default "md". */
  size?: ButtonGroupSize;
  orientation?: ButtonGroupOrientation;
  /** When a row does not fit, segments with an icon drop their label. Horizontal only. Default true. */
  collapseLabels?: boolean;
  /** Disables every segment and the menu. */
  disabled?: boolean;
  className?: string;
}

/** Key of the chevron segment. */
const MENU = "su-button-group-menu";

const Chevron = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 transition-[rotate] duration-(--su-dur-fast) ease-(--su-ease-out) in-aria-expanded:rotate-180 motion-reduce:transition-none">
    <path d="M4.5 6.5L8 10l3.5-3.5" />
  </svg>
);

/** The chevron as a Menu trigger: Menu hands its ref and handlers here, and they go on the button inside the tooltip. */
function MenuSegment({ label, className, disabled, ref, ...rest }: { label: string; className: string; disabled?: boolean; ref?: Ref<HTMLButtonElement> } & Record<string, unknown>) {
  return (
    <Tooltip content={label}>
      <button ref={ref} type="button" data-key={MENU} aria-label={label} disabled={disabled} className={className} {...rest}>
        <span data-content="" className="inline-flex items-center">
          <Chevron />
        </span>
      </button>
    </Tooltip>
  );
}

const segmentsIn = (root: HTMLElement | null) => Array.from(root?.querySelectorAll<HTMLElement>("[data-key]") ?? []);
const isInert = (el: HTMLElement) => (el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true";

export function ButtonGroup({ items, menu, label, variant = "outline", size = "md", orientation = "horizontal", collapseLabels = true, disabled = false, className }: ButtonGroupProps) {
  const root = useRef<HTMLDivElement>(null);
  const vertical = orientation === "vertical";
  const solid = variant === "solid";

  // The highlight sits on the pointer's segment, else the pressed one (touch), else the open menu's chevron, else keyboard focus.
  const [hover, setHover] = useState<string | null>(null);
  const [pressed, setPressed] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const active = hover ?? pressed ?? (menuOpen ? MENU : null) ?? focused;
  const keys = [...items.map((i) => i.id), ...(menu ? [MENU] : [])];
  const activeIndex = active ? keys.indexOf(active) : -1;
  const inertKey = `${disabled}${items.map((i) => (i.disabled ? 1 : 0)).join("")}`;

  const { ref: hiRef, place } = useIndicator<HTMLSpanElement>();
  const [shownOn, setShownOn] = useState<string | null>(null);
  const shown = useRef<string | null>(null);
  // Keyboard moves land on the new segment at once; only pointer moves glide.
  const keyboardMove = useRef(false);

  useLayoutEffect(() => {
    const group = root.current;
    const node = segmentsIn(group).find((n) => n.dataset.key === active);
    // Hovering a disabled segment shows nothing; focus on one still shows where the keyboard is.
    if (!group || !node || (isInert(node) && active !== focused)) {
      shown.current = null;
      setShownOn(null);
      return;
    }
    const r = localRect(node, group);
    place({ x: r.left - group.clientLeft + group.scrollLeft, y: r.top - group.clientTop + group.scrollTop, w: r.width, h: r.height }, !shown.current || keyboardMove.current);
    shown.current = active;
    setShownOn(active);
    // inertKey re-checks a segment that turns disabled under a still pointer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, inertKey]);

  // Segments resize when a label changes or labels fold; the highlight stays on its segment.
  const keyList = keys.join("|");
  useEffect(() => {
    const group = root.current;
    if (!group || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const node = segmentsIn(group).find((n) => n.dataset.key === shown.current);
      if (!node) return;
      const r = localRect(node, group);
      place({ x: r.left - group.clientLeft + group.scrollLeft, y: r.top - group.clientTop + group.scrollTop, w: r.width, h: r.height }, true);
    });
    ro.observe(group);
    segmentsIn(group).forEach((n) => ro.observe(n));
    return () => ro.disconnect();
  }, [keyList, place]);

  // Labels fold into icons when the row overflows, and come back once the container has room for the full row again.
  const [compact, setCompact] = useState(false);
  // Fewer actions need less room: unfold, and the check below folds again if they still do not fit. More of them never do.
  const [fittedKeys, setFittedKeys] = useState(keyList);
  if (fittedKeys !== keyList) {
    setFittedKeys(keyList);
    if (keys.length < fittedKeys.split("|").length) setCompact(false);
  }
  // Folding builds the segments again: the one with keyboard focus gets it back.
  useLayoutEffect(() => {
    if (focused && document.activeElement === document.body) segmentsIn(root.current).find((n) => n.dataset.key === focused)?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the segments fold or unfold
  }, [compact]);
  const fullWidth = useRef(0);
  const collapsible = collapseLabels && !vertical && items.some((i) => i.icon && !i.iconOnly && i.content === undefined);
  useEffect(() => {
    const group = root.current;
    const parent = group?.parentElement;
    if (!group || !parent || !collapsible || typeof ResizeObserver === "undefined") return;
    const check = () => {
      const box = getComputedStyle(parent);
      const room = parent.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight);
      if (group.dataset.compact === undefined) {
        if (group.scrollWidth > group.clientWidth + 1) {
          fullWidth.current = group.scrollWidth + 2;
          setCompact(true);
        }
      } else if (room >= fullWidth.current) setCompact(false);
    };
    const ro = new ResizeObserver(check);
    ro.observe(group);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [collapsible, keyList]);

  // Pressing tracks the segment under the finger, so touch gets the highlight a pointer gets on hover.
  useEffect(() => {
    if (!pressed) return;
    const release = () => setPressed(null);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [pressed]);

  const hit = (e: PointerEvent) => {
    const node = (e.target as HTMLElement).closest<HTMLElement>("[data-key]");
    return node && root.current?.contains(node) && !isInert(node) ? (node.dataset.key ?? null) : null;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    keyboardMove.current = false;
    if (e.pointerType !== "touch") setHover(hit(e));
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    keyboardMove.current = false;
    if (e.button === 0) setPressed(hit(e));
  };

  // Keyboard focus shows the highlight; a mouse click focuses without it, so nothing stays lit after the pointer leaves.
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const key = (e.target as HTMLElement).dataset.key;
    if (key === undefined) return;
    let visible = true;
    try {
      visible = (e.target as HTMLElement).matches(":focus-visible");
    } catch {
      /* older engines */
    }
    setFocused(visible ? key : null);
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!root.current?.contains(e.relatedTarget as Node | null)) setFocused(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    keyboardMove.current = true;
    if (e.defaultPrevented) return;
    // Disabled segments stay focusable (aria-disabled), so the keyboard can find them.
    const list = segmentsIn(root.current).filter((n) => !(n as HTMLButtonElement).disabled);
    const i = list.findIndex((n) => n === document.activeElement);
    if (i < 0) return;
    const rtl = !vertical && getComputedStyle(root.current!).direction === "rtl";
    const fwd = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
    const back = vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
    const last = list.length - 1;
    const to = e.key === fwd ? (i === last ? 0 : i + 1) : e.key === back ? (i === 0 ? last : i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    list[to]!.focus();
  };

  // A label that changes right after its segment is pressed ("Copied") is announced once; the quiet revert is not.
  const [announcement, setAnnouncement] = useState("");
  const labels = useRef<Map<string, string> | null>(null);
  const activated = useRef({ key: "", at: 0 });
  const labelList = items.map((i) => `${i.id}\u0000${i.label}`).join("\u0001");
  useEffect(() => {
    const prev = labels.current;
    labels.current = new Map(items.map((i) => [i.id, i.label]));
    if (!prev) return;
    const recent = performance.now() - activated.current.at < 1000;
    const changed = items.filter((i) => recent && i.id === activated.current.key && prev.has(i.id) && prev.get(i.id) !== i.label && i.content === undefined);
    if (changed.length) setAnnouncement(changed.map((i) => i.label).join(", "));
    // labelList carries the only part of items this effect reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelList]);

  // The event's timeStamp shares performance.now()'s clock.
  const select = (item: ButtonGroupItem, at: number) => {
    activated.current = { key: item.id, at };
    item.onSelect?.();
  };
  /** A divider hides when the highlight sits on either side of it. */
  const quiet = (i: number) => shownOn !== null && activeIndex >= 0 && (i === activeIndex || i === activeIndex + 1);

  const md = size === "md";
  const segmentBase = cn(
    "relative z-[1] inline-flex flex-none cursor-pointer items-center justify-center font-medium whitespace-nowrap no-underline select-none touch-manipulation",
    "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-[3px] focus-visible:outline-ring",
    md ? "h-[30px] min-w-[30px] gap-2 px-3.5 text-[13.5px] pointer-coarse:h-[38px] pointer-coarse:min-w-[38px]" : "h-[26px] min-w-[26px] gap-1.5 px-3 text-[12.5px] pointer-coarse:h-[34px] pointer-coarse:min-w-[34px]",
    md ? "rounded-[8px]" : "rounded-[7px]",
    vertical && "w-full justify-start",
    "aria-disabled:cursor-not-allowed disabled:cursor-not-allowed [&[aria-disabled=true]>[data-content]]:opacity-40",
    "[&_svg]:flex-none",
    md ? "[&_svg]:size-4" : "[&_svg]:size-3.5",
  );
  const square = md ? "w-[30px] px-0 pointer-coarse:w-[38px]" : "w-[26px] px-0 pointer-coarse:w-[34px]";
  const divider = cn(
    "before:pointer-events-none before:absolute before:bg-current before:opacity-15 before:transition-opacity before:duration-(--su-dur-fast) motion-reduce:before:transition-none",
    vertical ? "before:inset-x-2.5 before:-top-px before:h-px" : cn("before:-left-px before:w-px", md ? "before:inset-y-2" : "before:inset-y-1.5"),
  );
  // Content dips while pressed and springs back; the group and its neighbours stay still.
  const content = cn("relative inline-flex items-center transition-transform duration-(--su-dur) ease-(--su-ease-spring) motion-reduce:transition-none", md ? "gap-2" : "gap-1.5");

  const segment = (item: ButtonGroupItem, i: number) => {
    const off = item.disabled && !disabled;
    const folded = compact && !!item.icon && !item.iconOnly && item.content === undefined;
    const named = item.iconOnly || item.content !== undefined || folded;
    const tip = item.iconOnly || folded;
    const sizers = item.iconOnly || item.content !== undefined || folded ? [] : [...new Set([item.label, ...(item.reserve ?? [])])];
    const body = (
      <span
        data-content=""
        className={cn(
          content,
          item.iconOnly || folded ? "in-[[data-key]:active:not([aria-disabled=true])]:scale-90" : "in-[[data-key]:active:not([aria-disabled=true])]:scale-[.97]",
          "motion-reduce:in-[[data-key]:active]:scale-none",
        )}
      >
        {item.icon && <span aria-hidden="true" className="contents">{item.icon}</span>}
        {item.content !== undefined ? (
          <span aria-hidden="true" className="inline-flex items-center tabular-nums">
            {item.content}
          </span>
        ) : (
          !item.iconOnly &&
          !folded && (
            <span aria-hidden="true" className="inline-grid justify-items-center">
              {sizers.map((t) => (
                <span key={t} className="invisible col-start-1 row-start-1">
                  {t}
                </span>
              ))}
              <SwapText value={item.label} className="col-start-1 row-start-1">
                {item.label}
              </SwapText>
            </span>
          )
        )}
      </span>
    );
    const common = {
      "data-key": item.id,
      "data-quiet": quiet(i) || undefined,
      "aria-label": named ? item.label : undefined,
      className: cn(segmentBase, (item.iconOnly || folded) && square, i > 0 && divider, i > 0 && "data-[quiet]:before:opacity-0"),
    };
    const el: ReactElement =
      item.href && !off && !disabled ? (
        <a key={item.id} {...common} href={item.href} onClick={(e) => select(item, e.timeStamp)}>
          {body}
          {!named && <span className="sr-only">{item.label}</span>}
        </a>
      ) : (
        <button key={item.id} {...common} type="button" disabled={disabled} aria-disabled={off || undefined} onClick={off ? undefined : (e) => select(item, e.timeStamp)}>
          {body}
          {!named && <span className="sr-only">{item.label}</span>}
        </button>
      );
    return tip ? (
      <Tooltip key={item.id} content={item.label} side={vertical ? "right" : "top"}>
        {el}
      </Tooltip>
    ) : (
      el
    );
  };

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      aria-disabled={disabled || undefined}
      data-orientation={orientation}
      data-compact={compact ? "" : undefined}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setHover(null)}
      onPointerDown={onPointerDown}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      className={cn(
        "relative isolate inline-flex max-w-full align-middle",
        vertical ? "flex-col items-stretch" : "items-stretch overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        md ? "rounded-[10px]" : "rounded-[9px]",
        solid
          ? "bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))] shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.14)]"
          : "bg-card text-foreground shadow-[inset_0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)] dark:bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))]",
        "p-px aria-disabled:opacity-50",
        className,
      )}
    >
      <MotionStyle />
      {/* The travelling highlight: the indicator spring sets its box; the visible fill is inset so the border stays crisp. */}
      <span
        ref={hiRef}
        aria-hidden="true"
        data-on={shownOn ? "" : undefined}
        data-pressed={pressed && pressed === active ? "" : undefined}
        className={cn(
          "pointer-events-none absolute top-0 left-0 z-0 opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) data-[on]:opacity-100 motion-reduce:transition-none",
          "before:absolute before:inset-[2px] before:rounded-[6px] before:transition-colors before:duration-(--su-dur-fast)",
          solid
            ? "before:bg-[color-mix(in_srgb,var(--su-accent-foreground,var(--primary-foreground))_14%,transparent)] data-[pressed]:before:bg-[color-mix(in_srgb,var(--su-accent-foreground,var(--primary-foreground))_22%,transparent)]"
            : "before:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] data-[pressed]:before:bg-[color-mix(in_srgb,var(--foreground)_11%,transparent)]",
        )}
      />
      {items.map(segment)}
      {menu && (
        <Dropdown
          aria-label={menu.label}
          items={menu.items}
          onSelect={(item) => menu.onSelect?.(item)}
          align={vertical ? "start" : "end"}
          open={menuOpen}
          onOpenChange={setMenuOpen}
          trigger={
            <MenuSegment
              label={menu.label}
              disabled={disabled}
              className={cn(segmentBase, md ? "w-[26px] px-0 pointer-coarse:w-[34px]" : "w-[22px] px-0 pointer-coarse:w-[30px]", vertical && "w-full justify-center", items.length > 0 && divider, quiet(items.length) && "before:opacity-0", "opacity-80 aria-expanded:opacity-100")}
            />
          }
        />
      )}
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}

export default ButtonGroup;
