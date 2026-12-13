"use client";
/** @registry name="assistant-launcher" type="ui" title="Assistant Launcher" description="A corner launcher with an unread count and a nudge, opening a small chat panel with status, greeting, popular questions and a message box." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/launcher-bubble.tsx @37792a4. */

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useExit } from "@/components/ui/some-uiux/use-floating";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type AssistantStatus = "online" | "away" | "offline";

export interface AssistantLauncherProps {
  /** The assistant's name, in the header and the launcher's label. */
  name: string;
  /** A mark for the assistant. Default: its initials on the accent tint. */
  avatar?: ReactNode;
  /** The first message in the panel. */
  greeting: ReactNode;
  status?: AssistantStatus;
  /** Next to the status, e.g. "Replies in about a minute". */
  replyTime?: string;
  /** One-tap questions under the greeting. */
  prompts?: string[];
  onPick?: (prompt: string) => void;
  /** Adds a message box to the panel; called with what was typed. */
  onStart?: (message: string) => void;
  placeholder?: string;
  /** A count on the launcher while the panel is closed. */
  unread?: number;
  /** A short message next to the closed launcher, as a nudge. */
  teaser?: string;
  /** Adds a close button to the teaser. */
  onDismissTeaser?: () => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Corner of the screen. Default "right". */
  side?: "left" | "right";
  /** Place it in the nearest positioned ancestor instead of the viewport (a preview, a device frame). */
  contained?: boolean;
  /** Replaces the greeting and prompts, e.g. with a real thread. */
  children?: ReactNode;
  className?: string;
}

const STATUS: Record<AssistantStatus, { label: string; dot: string }> = {
  online: { label: "Online", dot: "bg-emerald-500" },
  away: { label: "Away", dot: "bg-amber-500" },
  offline: { label: "Offline", dot: "bg-muted-foreground" },
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** A support-style launcher: a round button in the corner with an unread count, opening a small chat panel. */
export function AssistantLauncher({
  name,
  avatar,
  greeting,
  status = "online",
  replyTime,
  prompts,
  onPick,
  onStart,
  placeholder = "Ask a question…",
  unread = 0,
  teaser,
  onDismissTeaser,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = "right",
  contained = false,
  children,
  className,
}: AssistantLauncherProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOwn(v);
    onOpenChange?.(v);
  };
  const { mounted, closing } = useExit(open);
  const panelRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState("");
  const id = useId();
  const returnFocus = useRef(false);

  // Opening moves focus into the panel; closing from inside it brings focus back to the launcher.
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && !wasOpen.current) panelRef.current?.focus({ preventScroll: true });
    if (!open && wasOpen.current && returnFocus.current) bubbleRef.current?.focus({ preventScroll: true });
    returnFocus.current = false;
    wasOpen.current = open;
  }, [open]);

  const close = () => {
    returnFocus.current = Boolean(panelRef.current?.contains(document.activeElement));
    setOpen(false);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onStart?.(text);
    setDraft("");
  };

  const mark = (
    <span aria-hidden="true" className="relative flex-none">
      <span className="grid size-9 place-items-center overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_14%,var(--card))] text-[12px] font-semibold text-[color:var(--su-accent,var(--primary))] [&>img]:size-full [&>img]:object-cover [&>svg]:size-4.5">
        {avatar ?? initials(name)}
      </span>
      <span className={cn("absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-popover", STATUS[status].dot)} />
    </span>
  );

  return (
    <div
      data-slot="assistant-launcher"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          close();
        }
      }}
      className={cn(
        "pointer-events-none z-50 flex flex-col justify-end gap-3",
        contained ? "absolute inset-4" : "fixed inset-4 sm:inset-5",
        side === "right" ? "items-end" : "items-start",
        className,
      )}
    >
      {mounted && (
        <div
          ref={panelRef}
          role="dialog"
          aria-labelledby={`${id}-name`}
          aria-describedby={`${id}-status`}
          tabIndex={-1}
          data-state={closing ? "closed" : "open"}
          className={cn(
            "pointer-events-auto flex max-h-[min(34rem,100%)] min-h-0 w-full max-w-[22rem] flex-col overflow-hidden rounded-2xl bg-popover text-popover-foreground outline-none",
            "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_24px_48px_-16px_rgb(0_0_0/0.35),0_4px_12px_rgb(0_0_0/0.06)]",
            side === "right" ? "origin-bottom-right" : "origin-bottom-left",
            "transition-[opacity,scale] duration-(--su-dur) ease-(--su-ease-out) starting:scale-95 starting:opacity-0 data-[state=closed]:pointer-events-none data-[state=closed]:scale-95 data-[state=closed]:opacity-0 data-[state=closed]:duration-(--su-dur-fast) motion-reduce:transition-none",
          )}
        >
          <div className="flex items-center gap-3 border-b px-4 py-3">
            {mark}
            <div className="min-w-0 flex-1">
              <p id={`${id}-name`} className="truncate text-[14px] font-semibold">
                {name}
              </p>
              <p id={`${id}-status`} className="truncate text-[12.5px] text-muted-foreground">
                {[STATUS[status].label, replyTime].filter(Boolean).join(" · ")}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={close}
              className={cn("grid size-8 flex-none place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground pointer-coarse:size-10", focusRing)}
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="size-4">
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>
          </div>

          <div className="su-scroll-auto min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {children ?? (
              <>
                <div className="max-w-[90%] rounded-2xl rounded-tl-md bg-muted px-3.5 py-2.5 text-[13.5px] leading-relaxed">{greeting}</div>
                {prompts && prompts.length > 0 && (
                  <div className="mt-4">
                    <p id={`${id}-prompts`} className="mb-2 text-[12px] text-muted-foreground">
                      Popular questions
                    </p>
                    <ul aria-labelledby={`${id}-prompts`} className="grid gap-1.5">
                      {prompts.map((p) => (
                        <li key={p}>
                          {onPick ? (
                            <button
                              type="button"
                              onClick={() => onPick(p)}
                              className={cn(
                                "group flex w-full items-center gap-2 rounded-xl border bg-card px-3 py-2 text-left text-[13.5px] leading-snug transition-colors duration-(--su-dur-fast) hover:bg-muted pointer-coarse:py-3",
                                focusRing,
                              )}
                            >
                              <span className="min-w-0 flex-1">{p}</span>
                              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur-fast) group-hover:translate-x-0.5 motion-reduce:transition-none">
                                <path d="m6 4 4 4-4 4" />
                              </svg>
                            </button>
                          ) : (
                            <span className="block rounded-xl border px-3 py-2 text-[13.5px] leading-snug">{p}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>

          {onStart && (
            <form onSubmit={submit} className="flex items-center gap-2 border-t p-2.5">
              <input
                aria-label={`Message ${name}`}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={placeholder}
                className="h-9 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-[13.5px] outline-none placeholder:text-muted-foreground focus-visible:bg-muted/50 pointer-coarse:h-11 pointer-coarse:text-base"
              />
              <button
                type="submit"
                aria-label="Send"
                disabled={!draft.trim()}
                className={cn(
                  "grid size-9 flex-none place-items-center rounded-full bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))] transition-[opacity,scale] duration-(--su-dur-fast) not-disabled:active:scale-95 disabled:opacity-35 pointer-coarse:size-11",
                  focusRing,
                )}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                  <path d="M8 13V3.5M3.75 7.5 8 3.25l4.25 4.25" />
                </svg>
              </button>
            </form>
          )}
        </div>
      )}

      {!open && teaser && (
        <div className={cn("pointer-events-auto relative flex max-w-64 items-start gap-1 rounded-2xl bg-popover py-2.5 pr-1.5 pl-3.5 text-popover-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3)] motion-safe:animate-[su-pop_var(--su-dur)_var(--su-ease-out)_both]", side === "right" ? "rounded-br-md" : "rounded-bl-md")}>
          <button type="button" onClick={() => setOpen(true)} className={cn("min-w-0 flex-1 rounded-[4px] text-left text-[13.5px] leading-snug", focusRing)}>
            {teaser}
          </button>
          {onDismissTeaser && (
            <button
              type="button"
              aria-label="Dismiss"
              onClick={onDismissTeaser}
              className={cn("relative -mt-1 grid size-6 flex-none place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-2", focusRing)}
            >
              <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3">
                <path d="m3 3 6 6M9 3 3 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      )}

      <button
        ref={bubbleRef}
        type="button"
        aria-expanded={open}
        aria-label={open ? `Close ${name}` : unread > 0 ? `Open ${name}, ${unread} unread` : `Open ${name}`}
        onClick={() => (open ? close() : setOpen(true))}
        className={cn(
          "pointer-events-auto relative grid size-13 flex-none place-items-center rounded-full bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))]",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_8px_24px_-8px_rgb(0_0_0/0.45),0_2px_6px_rgb(0_0_0/0.12)] transition-[scale] duration-(--su-dur-fast) ease-(--su-ease-out) hover:scale-[1.04] active:scale-95 motion-reduce:transition-none",
          focusRing,
        )}
      >
        <span aria-hidden="true" className="grid [&>svg]:[grid-area:1/1] [&>svg]:size-[22px] [&>svg]:transition-[opacity,rotate,scale] [&>svg]:duration-(--su-dur) [&>svg]:ease-(--su-ease-out) motion-reduce:[&>svg]:transition-none">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={cn(open && "scale-75 -rotate-45 opacity-0")}>
            <path d="M20.25 11.5c0 4.28-3.7 7.75-8.25 7.75-1.2 0-2.35-.24-3.38-.68L3.75 20l1.3-3.7A7.4 7.4 0 0 1 3.75 11.5c0-4.28 3.7-7.75 8.25-7.75s8.25 3.47 8.25 7.75Z" />
          </svg>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn(!open && "scale-75 rotate-45 opacity-0")}>
            <path d="m6 9.5 6 6 6-6" />
          </svg>
        </span>
        {unread > 0 && !open && (
          <span aria-hidden="true" className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] leading-none font-semibold tabular-nums text-white ring-2 ring-background motion-safe:animate-[su-pop_var(--su-dur)_var(--su-ease-out)_both]">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
    </div>
  );
}

export default AssistantLauncher;
