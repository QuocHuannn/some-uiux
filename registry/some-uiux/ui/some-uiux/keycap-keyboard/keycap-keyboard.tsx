"use client";

/**
 * KeycapKeyboard: a board of keycaps you type on, with what you typed above it. A physical key or a press on a cap
 * sinks the cap into its housing (a fast drop, a springy return) and lights the board under it; the light fades
 * slowly, so quick typing leaves a trail. Letters print in capitals and the number row shows both of its characters,
 * like real caps; Shift and Caps Lock swap the legends live.
 * Presses write one data attribute on the cap's element: React renders only for the text and for Shift or Caps Lock.
 * The board fits its container (a container query sets one size unit) and, in "auto", narrow boards switch to a
 * letters-only layout without measuring. Reduced motion keeps the light and the legends but drops the travel and the
 * caret blink.
 */
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { FULL, LETTERS, capFor, rowUnits, type CapDef, type KeyToken } from "./keycap-keyboard-layouts";

export type { KeyToken } from "./keycap-keyboard-layouts";

export interface KeycapKeyboardProps {
  /** The text, controlled. */
  value?: string;
  /** Starting text when uncontrolled. Default "". */
  defaultValue?: string;
  /** Every change, with the whole text. */
  onValueChange?: (value: string) => void;
  /** "full": number row, punctuation and modifier keys; "letters": the three alphabet rows over a space row; "auto" shows full when the board is at least 560px wide. Default "auto". */
  layout?: "auto" | "full" | "letters";
  /** Your own rows instead of a layout: characters, or "enter", "backspace", "space", "caps", "tab", "shift", "ctrl", "alt", "meta", "gap". Add a width after a colon: "space:4". */
  keys?: KeyToken[][];
  /** Longest text kept; the oldest characters are trimmed first. Default 500. */
  maxLength?: number;
  /** "board": keys type while focus is in the component. "page": keys typed anywhere on the page type here too, except in other fields and with Ctrl, Alt or Cmd. Default "board". */
  capture?: "board" | "page";
  /** Text in the empty display. Default "Press any key". */
  placeholder?: string;
  /** Show the typed text above the board. Turn it off to show the value somewhere of your own. Default true. */
  showText?: boolean;
  /** Accessible name of the board. Default "Keycaps". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

const CSS = `
@keyframes su-keycap-keyboard-char { from { opacity: 0; transform: translateY(0.12em); } }
@keyframes su-keycap-keyboard-caret { 50% { opacity: 0; } }
[data-keycaps] [data-cap] { transition: translate 200ms cubic-bezier(.3,1.6,.55,1), box-shadow 200ms cubic-bezier(.3,1.6,.55,1); }
[data-keycaps] [data-cap][data-down] { translate: 0 var(--su-kc-travel); box-shadow: 0 0 0 0 var(--su-kc-skirt), 0 0 0 0 transparent; transition-duration: 35ms; transition-timing-function: linear; }
[data-keycaps] [data-cap] [data-glow] { transition: opacity 700ms cubic-bezier(.22,1,.36,1); }
[data-keycaps] [data-cap][data-down] [data-glow] { opacity: 1; transition-duration: 40ms; }
@media (prefers-reduced-motion: reduce) {
  [data-keycaps] [data-cap], [data-keycaps] [data-cap][data-down] { translate: none; transition: none; }
  [data-keycaps] [data-cap][data-down] { box-shadow: 0 var(--su-kc-travel) 0 0 var(--su-kc-skirt); }
}
`;

/** Elements of a text field: keys typed in them never reach the board in page mode. */
const isField = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

const icon = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-[1.15em]" } as const;
function Legend({ cap, upper }: { cap: CapDef; upper: boolean }) {
  switch (cap.kind) {
    case "shift":
      return (
        <svg {...icon}>
          <path d="M8 2.75 13.25 8.5H10.5v4.75h-5V8.5H2.75Z" />
        </svg>
      );
    case "backspace":
      return (
        <svg {...icon}>
          <path d="M5.5 3.5h8.25v9H5.5L1.75 8Z" />
          <path d="m8 6.25 3.5 3.5M11.5 6.25 8 9.75" />
        </svg>
      );
    case "enter":
      return (
        <svg {...icon}>
          <path d="M13.25 3v4.5a2 2 0 0 1-2 2H3" />
          <path d="M5.75 6.75 3 9.5l2.75 2.75" />
        </svg>
      );
    case "tab":
      return (
        <svg {...icon}>
          <path d="M2.5 8h10M9 4.5 12.5 8 9 11.5M13.5 4v8" />
        </svg>
      );
    case "caps":
      return (
        <svg {...icon}>
          <path d="M8 2.75 12.75 8H10.25v2.75h-4.5V8H3.25Z" />
          <path d="M5.75 13.25h4.5" />
        </svg>
      );
    case "space":
      return null;
    case "mod":
      return <span className="text-[0.78em] lowercase opacity-80">{cap.legend}</span>;
    default: {
      const [plain = "", shifted = ""] = cap.chars ?? [];
      if (/^[a-z]$/i.test(plain)) return <span>{upper ? shifted : plain.toUpperCase()}</span>;
      if (plain === shifted) return <span>{plain}</span>;
      // Two legends, like a printed number-row cap: the shifted one on top.
      return (
        <span className="grid leading-[1.05]">
          <span className={cn("text-[0.78em]", upper ? "text-foreground" : "opacity-55")}>{shifted}</span>
          <span className={upper ? "opacity-55" : undefined}>{plain}</span>
        </span>
      );
    }
  }
}

interface CapProps {
  cap: CapDef;
  upper: boolean;
  on: boolean;
  active: boolean;
  onPress: (cap: CapDef, how: "pointer" | "click") => void;
  onRelease: (cap: CapDef) => void;
}

const Cap = memo(function Cap({ cap, upper, on, active, onPress, onRelease }: CapProps) {
  const fromPointer = useRef(false);
  if (cap.kind === "gap") return <span aria-hidden style={{ flex: `${cap.w} ${cap.w} 0` }} />;
  const toggles = cap.kind === "shift" || cap.kind === "caps";
  return (
    <button
      type="button"
      data-cap=""
      data-code={cap.code}
      aria-label={cap.name}
      aria-pressed={toggles ? on : undefined}
      tabIndex={active ? 0 : -1}
      onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0) return;
        fromPointer.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        onPress(cap, "pointer");
      }}
      onPointerUp={() => onRelease(cap)}
      onPointerCancel={() => onRelease(cap)}
      onClick={() => {
        // A pointer already typed on its down; a click from Enter, Space or assistive tech types here.
        if (fromPointer.current) {
          fromPointer.current = false;
          return;
        }
        onPress(cap, "click");
      }}
      style={{ flex: `${cap.w} ${cap.w} 0` }}
      className={cn(
        "relative isolate flex h-(--su-kc-u) min-w-0 cursor-pointer touch-manipulation items-center justify-center rounded-[calc(var(--su-kc-u)*0.2)] border text-[calc(var(--su-kc-u)*0.36)] font-medium select-none",
        "shadow-[0_var(--su-kc-travel)_0_0_var(--su-kc-skirt),0_calc(var(--su-kc-travel)*1.6)_calc(var(--su-kc-travel)*2.2)_0_rgb(0_0_0/0.12)]",
        cap.kind === "enter" ? "border-primary/40 bg-primary text-primary-foreground [--su-kc-skirt:color-mix(in_srgb,var(--primary)_62%,black)]" : "border-border bg-card text-foreground",
        "aria-pressed:bg-[color-mix(in_srgb,var(--primary)_14%,var(--card))] aria-pressed:text-primary",
        focusRing,
      )}
    >
      <span data-glow aria-hidden className="pointer-events-none absolute -inset-[45%] -z-10 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--su-kc-light)_55%,transparent),transparent)] opacity-0 blur-[2px]" />
      <span aria-hidden className="pointer-events-none">
        <Legend cap={cap} upper={upper} />
      </span>
    </button>
  );
});

export function KeycapKeyboard({
  value: controlled,
  defaultValue = "",
  onValueChange,
  layout = "auto",
  keys,
  maxLength = 500,
  capture = "board",
  placeholder = "Press any key",
  showText = true,
  label = "Keycaps",
  className,
  style,
}: KeycapKeyboardProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = controlled ?? own;
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);
  const root = useRef<HTMLDivElement>(null);
  const [shiftHeld, setShiftHeld] = useState(false);
  const [shiftLatch, setShiftLatch] = useState(false);
  const [caps, setCaps] = useState(false);
  const [typing, setTyping] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const repeat = useRef<{ wait?: ReturnType<typeof setTimeout>; every?: ReturnType<typeof setInterval> }>({});
  const flash = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const textId = useId();

  const boards = useMemo(() => {
    if (keys) return [{ id: "own", rows: keys.map((r) => r.map(capFor)) }];
    const full = { id: "full", rows: FULL.map((r) => r.map(capFor)) };
    const letters = { id: "letters", rows: LETTERS.map((r) => r.map(capFor)) };
    return layout === "full" ? [full] : layout === "letters" ? [letters] : [full, letters];
  }, [keys, layout]);

  // Roving focus inside the board: one Tab stop, arrows move between caps.
  // Each board keeps its own stop (only one board shows at a time): the last cap used, else its first cap.
  const [activeCode, setActiveCode] = useState("");

  const commit = useCallback(
    (next: string) => {
      const kept = next.length > maxLength ? next.slice(next.length - maxLength) : next;
      if (kept === valueRef.current) return;
      valueRef.current = kept;
      if (controlled === undefined) setOwn(kept);
      onValueChange?.(kept);
      setTyping(true);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(false), 600);
    },
    [controlled, maxLength, onValueChange],
  );
  const erase = useCallback(() => commit(Array.from(valueRef.current).slice(0, -1).join("")), [commit]);

  const light = useCallback((code: string, down: boolean) => {
    root.current?.querySelectorAll<HTMLElement>(`[data-code="${CSS_ESCAPE(code)}"]`).forEach((el) => {
      if (down) el.dataset.down = "";
      else delete el.dataset.down;
    });
  }, []);

  const shiftOn = shiftHeld || shiftLatch;
  const upper = shiftOn !== caps;
  const stateRef = useRef({ shiftOn, caps });
  useEffect(() => {
    stateRef.current = { shiftOn, caps };
  }, [shiftOn, caps]);

  const stopRepeat = () => {
    clearTimeout(repeat.current.wait);
    clearInterval(repeat.current.every);
    repeat.current = {};
  };

  const onPress = useCallback(
    (cap: CapDef, how: "pointer" | "click") => {
      setActiveCode(cap.code);
      if (how === "click") {
        // A keyboard or assistive-tech press: sink the cap briefly so it still reads as a press.
        light(cap.code, true);
        clearTimeout(flash.current.get(cap.code));
        flash.current.set(
          cap.code,
          setTimeout(() => light(cap.code, false), 120),
        );
      } else light(cap.code, true);
      switch (cap.kind) {
        case "shift":
          setShiftLatch((v) => !v);
          return;
        case "caps":
          setCaps((v) => !v);
          return;
        case "mod":
        case "tab":
          return;
        case "backspace":
          erase();
          if (how === "pointer") {
            stopRepeat();
            repeat.current.wait = setTimeout(() => {
              repeat.current.every = setInterval(erase, 70);
            }, 450);
          }
          return;
        case "enter":
          commit(`${valueRef.current}\n`);
          return;
        case "space":
          commit(`${valueRef.current} `);
          return;
        default: {
          const [plain = "", shifted = ""] = cap.chars ?? [];
          const { shiftOn: s, caps: c } = stateRef.current;
          const letter = /^[a-z]$/i.test(plain);
          commit(valueRef.current + ((letter ? s !== c : s) ? shifted : plain));
          setShiftLatch(false);
        }
      }
    },
    [commit, erase, light],
  );
  const onRelease = useCallback(
    (cap: CapDef) => {
      if (cap.kind === "backspace") stopRepeat();
      light(cap.code, false);
    },
    [light],
  );

  // Physical keys.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const target: HTMLElement | Window = capture === "page" ? window : el;
    const down = (ev: Event) => {
      const e = ev as KeyboardEvent;
      // An IME composing a character owns its keys.
      if (e.isComposing || e.keyCode === 229) return;
      const inside = e.target instanceof Node && el.contains(e.target);
      const mine = inside || e.target === document.body || e.target === document.documentElement;
      if (capture === "page" && !inside) {
        // Keys another widget handled, keys typed in fields, and Space or Enter activating a focused control stay theirs.
        if (e.defaultPrevented || isField(e.target)) return;
        if (!mine && (e.key === " " || e.key === "Enter")) return;
      }
      if (e.key === "Shift") setShiftHeld(true);
      if (typeof e.getModifierState === "function") setCaps(e.getModifierState("CapsLock"));
      const onCap = e.target instanceof HTMLElement && e.target.dataset.cap !== undefined;
      // Enter and Space on a focused cap press that cap (its click does it); arrows move between caps.
      if (onCap && (e.key === "Enter" || e.key === " " || e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End")) return;
      light(e.code, true);
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Backspace") {
        erase();
        if (mine) e.preventDefault();
      } else if (e.key === "Enter") {
        if (!onCap) {
          commit(`${valueRef.current}\n`);
          if (mine) e.preventDefault();
        }
      } else if (e.key.length === 1) {
        commit(valueRef.current + e.key);
        if (mine) e.preventDefault();
      }
    };
    const up = (ev: Event) => {
      const e = ev as KeyboardEvent;
      if (e.key === "Shift") setShiftHeld(false);
      light(e.code, false);
    };
    const clear = () => {
      setShiftHeld(false);
      el.querySelectorAll<HTMLElement>("[data-down]").forEach((n) => delete n.dataset.down);
      stopRepeat();
    };
    target.addEventListener("keydown", down);
    // Key up is heard everywhere: Tab, for one, lands on another element before it is released.
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      target.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [capture, commit, erase, light]);

  useEffect(() => {
    const timers = flash.current;
    return () => {
      clearTimeout(typingTimer.current);
      stopRepeat();
      timers.forEach(clearTimeout);
    };
  }, []);

  const onBoardKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.dataset.cap === undefined) return;
    const caps = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-cap]")).filter((n) => n.offsetParent !== null);
    const i = caps.indexOf(t);
    if (i < 0) return;
    let next: HTMLElement | undefined;
    if (e.key === "ArrowRight") next = caps[i + 1];
    else if (e.key === "ArrowLeft") next = caps[i - 1];
    else if (e.key === "Home") next = caps[0];
    else if (e.key === "End") next = caps[caps.length - 1];
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const r = t.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const rows = caps.filter((n) => {
        const b = n.getBoundingClientRect();
        return e.key === "ArrowUp" ? b.bottom <= r.top + 2 : b.top >= r.bottom - 2;
      });
      const rowY = rows.length ? (e.key === "ArrowUp" ? Math.max(...rows.map((n) => n.getBoundingClientRect().top)) : Math.min(...rows.map((n) => n.getBoundingClientRect().top))) : null;
      if (rowY !== null) {
        next = rows
          .filter((n) => Math.abs(n.getBoundingClientRect().top - rowY) < 2)
          .sort((a, b) => Math.abs(a.getBoundingClientRect().left + a.getBoundingClientRect().width / 2 - cx) - Math.abs(b.getBoundingClientRect().left + b.getBoundingClientRect().width / 2 - cx))[0];
      }
    } else return;
    e.preventDefault();
    if (next) {
      setActiveCode(next.dataset.code ?? "");
      next.focus();
    }
  };

  const chars = Array.from(value);
  const lastChar = chars[chars.length - 1];

  return (
    <div
      ref={root}
      data-slot="keycap-keyboard"
      data-keycaps=""
      className={cn("@container/kc grid w-full min-w-0 justify-items-center gap-5 [--su-kc-light:var(--primary)] [--su-kc-skirt:color-mix(in_srgb,var(--foreground)_16%,var(--border))]", className)}
      style={style}
    >
      <style href="su-keycap-keyboard" precedence="default">
        {CSS}
      </style>
      {showText && (
        <div
          id={textId}
          role="textbox"
          aria-readonly
          aria-multiline
          aria-label="Typed text"
          aria-placeholder={placeholder}
          tabIndex={0}
          className={cn("flex h-[2.7em] w-full max-w-[40rem] cursor-text flex-col-reverse overflow-hidden rounded-[10px] px-2 text-center text-[clamp(1.25rem,4.4cqw,1.875rem)] leading-[1.35] tracking-tight", focusRing)}
        >
          <p className="m-0 break-words whitespace-pre-wrap">
            {value ? (
              <>
                {chars.slice(0, -1).join("")}
                <span key={chars.length} className="inline-block animate-[su-keycap-keyboard-char_140ms_cubic-bezier(.22,1,.36,1)] whitespace-pre motion-reduce:animate-none">
                  {lastChar === "\n" ? "\n" : lastChar}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <span
              aria-hidden
              className={cn(
                "ml-px inline-block h-[1.05em] w-[2px] translate-y-[0.16em] rounded-full bg-primary",
                !typing && "animate-[su-keycap-keyboard-caret_1.05s_steps(1,end)_infinite] motion-reduce:animate-none",
              )}
            />
          </p>
        </div>
      )}
      {boards.map((b) => {
        // Room for the widest row in cap units: the caps, the gaps between them and the board's padding.
        const span = rowUnits(b.rows) * 1.16 + 0.4;
        const boardCaps = b.rows.flat().filter((c) => c.kind !== "gap");
        const active = boardCaps.some((c) => c.code === activeCode) ? activeCode : (boardCaps[0]?.code ?? "");
        return (
          <div
            key={b.id}
            role="group"
            aria-label={label}
            onKeyDown={onBoardKey}
            className={cn(
              "min-w-0 overflow-hidden rounded-[calc(var(--su-kc-u)*0.42)] border border-border bg-muted/50 p-[calc(var(--su-kc-u)*0.28)] dark:bg-muted/30",
              b.id === "full" && boards.length > 1 && "hidden @min-[560px]/kc:block",
              b.id === "letters" && boards.length > 1 && "@min-[560px]/kc:hidden",
            )}
            style={{ "--su-kc-u": `min(54px, calc(100cqw / ${span.toFixed(2)}))`, width: `min(100%, calc(var(--su-kc-u) * ${span.toFixed(2)}))` } as CSSProperties}
          >
            <div className="grid gap-[calc(var(--su-kc-u)*0.16)] [--su-kc-travel:calc(var(--su-kc-u)*0.085)]">
              {b.rows.map((r, i) => (
                <div key={i} className="flex gap-[calc(var(--su-kc-u)*0.16)]">
                  {r.map((cap, j) => (
                    <Cap
                      key={`${cap.code}-${j}`}
                      cap={cap}
                      upper={upper}
                      on={cap.kind === "shift" ? shiftOn : cap.kind === "caps" ? caps : false}
                      active={cap.code === active}
                      onPress={onPress}
                      onRelease={onRelease}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const CSS_ESCAPE = (s: string) => (typeof CSS !== "undefined" && typeof window !== "undefined" && "escape" in window.CSS ? window.CSS.escape(s) : s.replace(/["\\]/g, "\\$&"));
