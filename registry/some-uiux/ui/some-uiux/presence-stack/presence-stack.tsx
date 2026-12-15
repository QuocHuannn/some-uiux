"use client";
/** @registry name="presence-stack" type="ui" title="Presence Stack" description="A row of overlapping faces for whoever has the page open. Arrivals pop in and push their neighbours along, departures shrink out and the row closes up, and anyone past the limit is counted in a rolling +N chip. Small marks show who is active, idle or typing; pointing or arrowing along the row slides one name tag between faces, and a click lists everybody with their current activity." */

/*
 * Presence Stack. Faces are absolutely placed by transform and glide to their slots on the kit glide curve, so a burst
 * of joins and leaves blends into one movement (a CSS transition retargets from where a face is). A leaving face stays
 * drawn for its 160ms exit in the place it had. The stack reserves the width of a full stack so neighbours never move.
 */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, RowShell, SwapText, useMotionList } from "@/lib/some-uiux/motion";
import { AGENT_PALETTE, STATE_TEXT } from "@/lib/some-uiux/status";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Popover } from "@/components/ui/some-uiux/popover";

export type PresenceStatus = "active" | "idle" | "typing";

export interface PresencePerson {
  id: string;
  name: string;
  /** Photo URL. Initials on a tinted ground without one. */
  src?: string;
  status?: PresenceStatus;
  /** What they are doing, for the list: "Editing Pricing". Falls back to the status in words. */
  detail?: string;
}

export interface PresenceStackProps {
  /** Everyone here now, in display order. Ids key the faces, so the same person keeps their place. */
  people: readonly PresencePerson[];
  /** Faces shown before the rest fold into the +N counter. Default 4. */
  max?: number;
  /** Face diameter: 28, 36 or 44px. Default "md". */
  size?: "sm" | "md" | "lg";
  /** The side the stack is anchored to inside its reserved width. Default "start". */
  align?: "start" | "end";
  /** Your own id: that face's label and list row get a "(you)" suffix. */
  selfId?: string;
  /** Accessible name of the stack button; the count is added. Default "People here now". */
  label?: string;
  /** Heading of the list. Default "Here now". */
  heading?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Makes each row of the list a button (follow their cursor, jump to them). The list closes after a pick. */
  onPersonSelect?: (person: PresencePerson) => void;
  /** Announce joins and leaves politely. Default true. */
  announce?: boolean;
  className?: string;
  /** Point --su-presence-ring at the colour the stack sits on (a card, a toolbar) and the gaps around faces and dots blend in. */
  style?: CSSProperties;
}

const DIAMETER = { sm: 28, md: 36, lg: 44 } as const;
const FACE_TEXT = { sm: "text-[10px]", md: "text-[12px]", lg: "text-[14px]" } as const;
/** Avatar box per size, matching DIAMETER (the kit Avatar's own sizes are 32 and 44). */
const FACE_BOX = { sm: "size-7", md: "size-9", lg: "size-11" } as const;
/** Each face starts this share of a diameter after the previous one. */
const STEP = 0.66;
const LEAVE_MS = 170;

const STATUS_WORD: Record<PresenceStatus, string> = { active: "Active now", idle: "Idle", typing: "Typing" };
/** Status marks from the kit's state colours: done-green for here, a muted mix for idle. */
const ACTIVE_DOT = cn("bg-current", STATE_TEXT.finished);
const IDLE_DOT = "bg-[color-mix(in_srgb,var(--foreground)_32%,var(--background))]";
/** Idle: a photo fades and greys; initials drop their tint for the neutral ground, which keeps text contrast. */
const IDLE_FACE = "[&_img]:opacity-55 [&_img]:grayscale";

/** A stable tint per person, from the agent palette. */
function hueFor(id: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return AGENT_PALETTE[Math.abs(h) % AGENT_PALETTE.length]!;
}

/** "Noor", "Noor and Tomás", "Noor, Tomás and 2 others". */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 2) return names.join(" and ");
  return `${names[0]}, ${names[1]} and ${names.length - 2} other${names.length === 3 ? "" : "s"}`;
}

/** The sentence for who joined and who left between two rosters, or "" when nobody did. */
export function presenceChange(prev: readonly PresencePerson[], next: readonly PresencePerson[]): string {
  const before = new Set(prev.map((p) => p.id));
  const after = new Set(next.map((p) => p.id));
  const joined = next.filter((p) => !before.has(p.id)).map((p) => p.name);
  const left = prev.filter((p) => !after.has(p.id)).map((p) => p.name);
  return [joined.length ? `${joinNames(joined)} joined.` : "", left.length ? `${joinNames(left)} left.` : ""].filter(Boolean).join(" ");
}

function StatusMark({ status, d }: { status: PresenceStatus; d: number }) {
  const dot = Math.round(d * 0.28);
  const typing = status === "typing";
  return (
    <span aria-hidden="true" className="pointer-events-none absolute" style={{ right: -dot * 0.15, bottom: -dot * 0.15, height: dot }}>
      {/* The dot: green when active, grey when idle. It scales away while the typing pill scales in. */}
      <span
        className={cn(
          "absolute right-0 bottom-0 rounded-full shadow-[0_0_0_2px_var(--su-presence-ring,var(--background))] transition-[scale,opacity,background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
          status === "idle" ? IDLE_DOT : ACTIVE_DOT,
          typing && "scale-50 opacity-0",
        )}
        style={{ width: dot, height: dot }}
      />
      <span
        data-su-typing=""
        className={cn(
          "absolute right-0 bottom-0 flex origin-right items-center justify-center gap-[2px] rounded-full shadow-[0_0_0_2px_var(--su-presence-ring,var(--background))] transition-[scale,opacity] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
          ACTIVE_DOT,
          !typing && "scale-40 opacity-0",
        )}
        style={{ width: dot * 2.1, height: dot }}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn("block size-[2.5px] rounded-full bg-card", typing && "animate-[su-presence-stack-typing_900ms_ease-in-out_infinite] motion-reduce:animate-none group-data-[su-offscreen]/presence:[animation-play-state:paused]")}
            style={{ animationDelay: `${i * 140}ms` }}
          />
        ))}
      </span>
    </span>
  );
}

export function PresenceStack({
  people,
  max = 4,
  size = "md",
  align = "start",
  selfId,
  label = "People here now",
  heading = "Here now",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onPersonSelect,
  announce = true,
  className,
  style,
}: PresenceStackProps) {
  const d = DIAMETER[size];
  const step = Math.round(d * STEP);
  const cap = Math.max(1, Math.floor(max));
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOwnOpen(v);
    onOpenChange?.(v);
  };

  // Joins and leaves are diffed during render against the last roster, so the sentence lands with the change.
  const [roster, setRoster] = useState(people);
  const [live, setLive] = useState({ text: "", n: 0 });
  if (roster !== people) {
    const ids = (list: readonly PresencePerson[]) => list.map((p) => p.id).join("\u0000");
    setRoster(people);
    if (ids(roster) !== ids(people)) {
      const text = presenceChange(roster, people);
      if (text && announce) setLive((l) => ({ text, n: l.n + 1 }));
    }
  }

  // No "+1": the counter would take the room of the face it hides.
  const folds = people.length > cap + 1;
  const shownPeople = folds ? people.slice(0, cap) : people;
  const hiddenCount = folds ? people.length - cap : 0;
  const rows = useMotionList(shownPeople as PresencePerson[], (p) => p.id, LEAVE_MS);
  const slots = shownPeople.length + (folds ? 1 : 0);
  const reserve = d + cap * step;
  const stackW = slots ? d + (slots - 1) * step : d;

  // Slot of each row: live rows by order, a leaving row keeps the slot it had (the live rows before it).
  let liveIdx = 0;
  const placed = rows.map((r) => ({ r, slot: r.exiting ? Math.min(liveIdx, Math.max(0, slots - 1)) : liveIdx++ }));

  // Hover or arrow keys pick one face (or the counter) for the gliding name label.
  const [pick, setPick] = useState<number | null>(null);
  const [keyFocus, setKeyFocus] = useState(false);
  const shownPick = pick !== null && slots > 0 ? Math.min(pick, slots - 1) : null;
  const x = (slot: number) => (align === "start" ? slot * step : -(slots - 1 - slot) * step);
  const labelText =
    shownPick === null ? "" : folds && shownPick === slots - 1 ? `${hiddenCount} more` : shownPeople[shownPick] ? `${shownPeople[shownPick]!.name}${shownPeople[shownPick]!.id === selfId ? " (you)" : ""}` : "";

  // The label's width follows the name on the glide curve; its first width lands at once.
  const [lastPick, setLastPick] = useState(0);
  if (shownPick !== null && shownPick !== lastPick) setLastPick(shownPick);
  const outerRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const wasShown = useRef(false);
  useLayoutEffect(() => {
    const el = labelRef.current;
    const t = textRef.current;
    if (!el || !t) return;
    if (!labelText) {
      wasShown.current = false;
      return;
    }
    const w = t.offsetWidth + 16;
    if (!wasShown.current) {
      // The first show lands in place: no width growth and no glide from the last face shown.
      const outer = outerRef.current;
      el.style.transition = "none";
      if (outer) outer.style.transition = "opacity var(--su-dur-fast) var(--su-ease-out)";
      el.style.width = `${w}px`;
      el.getBoundingClientRect();
      el.style.transition = "";
      requestAnimationFrame(() => outer && (outer.style.transition = ""));
    } else el.style.width = `${w}px`;
    wasShown.current = true;
  }, [labelText]);

  // The typing dots are the only loop: they pause offscreen.
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) delete root.dataset.suOffscreen;
      else root.dataset.suOffscreen = "";
    });
    io.observe(root);
    return () => io.disconnect();
  }, []);

  const pickAt = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse" || !slots) return;
    const r = e.currentTarget.getBoundingClientRect();
    const local = e.clientX - r.left;
    // Each face owns the strip from its left edge to the next face's left edge; the last one owns the rest.
    setPick(Math.max(0, Math.min(slots - 1, Math.floor(local / step))));
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!slots) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setKeyFocus(true);
      const cur = shownPick ?? (e.key === "ArrowRight" ? -1 : slots);
      setPick(Math.max(0, Math.min(slots - 1, cur + (e.key === "ArrowRight" ? 1 : -1))));
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setKeyFocus(true);
      setPick(e.key === "Home" ? 0 : slots - 1);
    }
  };

  const count = `${people.length} ${people.length === 1 ? "person" : "people"}`;
  const ring = { ["--avatar-ring" as string]: "var(--su-presence-ring, var(--background))" } as CSSProperties;
  const listRows = useMotionList(people as PresencePerson[], (p) => p.id, LEAVE_MS + 60);

  const trigger = (
    <button
      type="button"
      aria-label={`${label}, ${people.length ? count : "nobody yet"}`}
      onPointerMove={pickAt}
      onPointerLeave={() => !keyFocus && setPick(null)}
      onFocus={(e) => {
        if (!e.currentTarget.matches(":focus-visible")) return;
        setKeyFocus(true);
        setPick(align === "start" ? 0 : Math.max(0, slots - 1));
      }}
      onBlur={() => {
        setKeyFocus(false);
        setPick(null);
      }}
      onKeyDown={onKey}
      className={cn("absolute top-0 rounded-full outline-none transition-[width] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", focusRing, align === "start" ? "left-0" : "right-0")}
      style={{ width: stackW, height: d }}
    >
      {slots === 0 && (
        <span aria-hidden="true" className={cn("absolute top-0 grid place-items-center rounded-full border border-dashed border-border text-muted-foreground", align === "start" ? "left-0" : "right-0")} style={{ width: d, height: d }}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="size-[45%]">
            <circle cx="8" cy="5.75" r="2.75" />
            <path d="M2.75 13.75c.9-2.4 2.9-3.75 5.25-3.75s4.35 1.35 5.25 3.75" />
          </svg>
        </span>
      )}
      {placed.map(({ r, slot }) => {
        const p = r.item;
        const status = p.status ?? "active";
        return (
          <span
            key={r.key}
            aria-hidden="true"
            className={cn("absolute top-0 transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", align === "start" ? "left-0" : "right-0")}
            style={{ transform: `translateX(${x(slot)}px)`, zIndex: slots - slot + (r.exiting ? 0 : 1) }}
          >
            <span
              className={cn(
                // flex, not block: no inline baseline gap under the avatar, so the status mark sits on its corner.
                // The faint outer hairline keeps pale faces apart on a light card.
                "relative flex rounded-full shadow-[0_0_0_2px_var(--su-presence-ring,var(--background)),0_0_0_3px_color-mix(in_srgb,var(--foreground)_10%,transparent)] transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                shownPick === slot && !r.exiting && "-translate-y-0.5",
                r.entering && !r.exiting && "animate-[su-presence-stack-in_var(--su-dur-pop)_var(--su-ease-pop)_backwards] motion-reduce:animate-none",
                r.exiting && "animate-[su-presence-stack-out_160ms_var(--su-ease-out)_forwards] motion-reduce:animate-none",
              )}
            >
              <Avatar
                label={p.name}
                src={p.src}
                hue={status === "idle" ? undefined : hueFor(p.id)}
                shape="circle"
                ring
                decorative
                className={cn(
                  FACE_BOX[size],
                  FACE_TEXT[size],
                  status === "idle" && IDLE_FACE,
                  // The face before covers this one's left third: centre the initials in the part that shows.
                  slot > 0 && "[&_[data-avatar-fallback]]:ps-[34%]",
                )}
                size="md"
              />
              <StatusMark status={status} d={d} />
            </span>
          </span>
        );
      })}
      {folds && (
        <span
          key="more"
          aria-hidden="true"
          className={cn("absolute top-0 transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", align === "start" ? "left-0" : "right-0")}
          style={{ transform: `translateX(${x(slots - 1)}px)`, zIndex: 0 }}
        >
          <span
            className={cn(
              "flex items-center justify-end rounded-full bg-muted font-semibold text-muted-foreground shadow-[0_0_0_2px_var(--su-presence-ring,var(--background))] transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
              FACE_TEXT[size],
              shownPick === slots - 1 && "-translate-y-0.5",
            )}
            style={{ width: d, height: d, paddingInlineEnd: Math.max(3, (d - step) / 2 - 3) }}
          >
            <Odometer value={hiddenCount} format={(n) => `+${n}`} />
          </span>
        </span>
      )}
    </button>
  );

  return (
    <div ref={rootRef} className={cn("group/presence relative inline-block flex-none align-middle", className)} style={{ ...ring, ...style, width: reserve, height: d }}>
      <MotionStyle />
      {/* The one name label, gliding between faces. */}
      <span
        ref={outerRef}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute bottom-full z-30 mb-2 transition-[transform,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
          align === "start" ? "left-0" : "right-0",
          labelText ? "opacity-100" : "opacity-0",
        )}
        style={{ transform: `translateX(${x(Math.min(lastPick, Math.max(0, slots - 1))) + (align === "start" ? d / 2 : -d / 2)}px)` }}
      >
        <span
          ref={labelRef}
          className={cn(
            "block -translate-x-1/2 overflow-hidden rounded-lg bg-foreground py-1 text-center text-[12px] font-medium whitespace-nowrap text-background shadow-sm transition-[width] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
            align === "end" && "translate-x-1/2",
          )}
        >
          <span ref={textRef} className="inline-block max-w-[16rem] truncate px-0 align-top">
            {labelText || "\u00a0"}
          </span>
        </span>
      </span>

      <Popover trigger={trigger} open={open} onOpenChange={setOpen} align={align} aria-label={heading} className="w-72 max-w-[calc(100vw-16px)] p-1.5">
        <div className="flex items-baseline justify-between gap-2 px-2 pt-1 pb-1.5">
          <p className="text-[12.5px] font-semibold">{heading}</p>
          <p className="text-[12px] text-muted-foreground tabular-nums">
            <Odometer value={people.length} />
          </p>
        </div>
        {people.length === 0 ? (
          <p className="px-2 pb-2 text-[12.5px] text-muted-foreground">Nobody else is here right now.</p>
        ) : (
          <ul className="max-h-[17.5rem] overflow-y-auto">
            {listRows.map((r) => {
              const p = r.item;
              const status = p.status ?? "active";
              const you = p.id === selfId;
              const what = p.detail ?? STATUS_WORD[status];
              const body = (
                <>
                  <span className="relative flex-none" style={ring}>
                    <Avatar label={p.name} src={p.src} hue={status === "idle" ? undefined : hueFor(p.id)} shape="circle" size="md" decorative className={cn("size-7 text-[10px]", status === "idle" && IDLE_FACE)} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">
                      {p.name}
                      {you && <span className="font-normal text-muted-foreground"> (you)</span>}
                    </span>
                    <span className="block truncate text-[12px] text-muted-foreground">
                      <SwapText value={what} className="inline-block max-w-full truncate align-top">
                        {what}
                      </SwapText>
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-2 flex-none rounded-full transition-colors duration-(--su-dur) motion-reduce:transition-none",
                      status === "idle" ? IDLE_DOT : ACTIVE_DOT,
                    )}
                  />
                </>
              );
              return (
                <RowShell key={r.key} row={r} as="li">
                  {onPersonSelect ? (
                    <button
                      type="button"
                      disabled={r.exiting}
                      onClick={() => {
                        onPersonSelect(p);
                        setOpen(false);
                      }}
                      aria-label={`${p.name}${you ? " (you)" : ""}, ${what}`}
                      className={cn("flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-start hover:bg-muted", focusRing, "focus-visible:-outline-offset-2")}
                    >
                      {body}
                    </button>
                  ) : (
                    <div className="flex items-center gap-2.5 px-2 py-1.5">{body}</div>
                  )}
                </RowShell>
              );
            })}
          </ul>
        )}
      </Popover>

      {announce && (
        <span role="status" aria-live="polite" className="sr-only">
          <span key={live.n}>{live.text}</span>
        </span>
      )}
    </div>
  );
}

export default PresenceStack;
