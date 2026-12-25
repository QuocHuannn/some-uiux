"use client";

import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { AI_COMMANDS, countLine, domToMd, findMarks, mdToHtml, replaceFirst, type AiCommand } from "./post-editor-utils";

export interface PostBodyHandle {
  focus: () => void;
  /** Replaces the first occurrence of `from` (the selection) with `to`, or appends when `from` is empty. */
  replace: (from: string, to: string) => void;
}

export interface PostEditorBodyProps {
  value: string;
  onChange: (md: string) => void;
  /** Underlines sentences over 32 words and words written twice. */
  underlines?: boolean;
  /** Ghost text: the next words, asked for a moment after the person stops typing at the end. */
  suggestNext?: (text: string, ctx: { signal: AbortSignal }) => Promise<string | null>;
  /** Called with the selected text, or "" once the selection collapses inside the editor. */
  onSelectionChange?: (text: string) => void;
  /** The "/" menu: the person picked a command. */
  onCommand?: (command: AiCommand) => void;
  commandsEnabled?: boolean;
  placeholder?: string;
  label?: string;
}

const ICONS = {
  bold: "M5 3.5h3.2a2.2 2.2 0 0 1 0 4.4H5zM5 7.9h3.8a2.3 2.3 0 0 1 0 4.6H5z",
  italic: "M9.5 3.5h-3M9.5 12.5h-3M9.8 3.5l-3.6 9",
  heading: "M4 3.5v9M12 3.5v9M4 8h8",
  list: "M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01",
  quote: "M4 7.5h2.2v2.2c0 1.2-.8 2-2 2.3M9.3 7.5h2.2v2.2c0 1.2-.8 2-2 2.3",
};

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const PROSE =
  "[&_h1]:mt-6 [&_h1]:mb-1 [&_h1]:text-[22px] [&_h1]:leading-tight [&_h1]:font-semibold [&_h2]:mt-5 [&_h2]:mb-0.5 [&_h2]:text-[19px] [&_h2]:leading-[1.45] [&_h2]:font-semibold [&_h2]:tracking-[-0.01em] [&_h3]:mt-4 [&_h3]:text-[16px] [&_h3]:font-semibold [&_:is(h1,h2,h3):first-child]:mt-0 [&_p]:my-0 [&_p+p]:mt-3 [&_ul]:mt-2.5 [&_ul]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mt-2.5 [&_ol]:mb-2.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_li]:pl-0.5 [&_li]:marker:text-muted-foreground [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_a]:underline [&_a]:underline-offset-2 [&_a]:cursor-text [&_strong]:font-semibold";

export const PostEditorBody = forwardRef<PostBodyHandle, PostEditorBodyProps>(function PostEditorBody(
  { value, onChange, underlines = false, suggestNext, onSelectionChange, onCommand, commandsEnabled = false, placeholder = "Start writing", label = "Post body" },
  ref,
) {
  const root = useRef<HTMLDivElement>(null);
  const emitted = useRef<string | null>(null);
  const [empty, setEmpty] = useState(!value.trim());
  const [active, setActive] = useState({ bold: false, italic: false, heading: false, list: false, quote: false });
  const [ghost, setGhost] = useState<string | null>(null);
  const [slash, setSlash] = useState<{ x: number; y: number } | null>(null);
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const marks = useMemo(() => (underlines ? findMarks(value) : []), [underlines, value]);
  const ghostTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ghostCtl = useRef<AbortController | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The placeholder follows a value from outside; typing sets it in emit.
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setEmpty(!value.trim());
  }

  // Render from Markdown whenever the value comes from outside, not when it is what the editor just wrote.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    if (emitted.current === value && el.innerHTML !== "") return;
    el.innerHTML = mdToHtml(value, marks);
    emitted.current = value;
  }, [value, marks]);

  const rerender = () => {
    const el = root.current;
    if (!el) return;
    el.innerHTML = mdToHtml(emitted.current ?? value, findMarks(emitted.current ?? value).filter(() => underlines));
  };

  const emit = () => {
    const el = root.current;
    if (!el) return;
    const md = domToMd(el);
    emitted.current = md;
    setEmpty(!md.trim());
    onChange(md);
  };

  useImperativeHandle(ref, () => ({
    focus: () => root.current?.focus(),
    replace: (from, to) => {
      const md = emitted.current ?? value;
      const next = from ? replaceFirst(md, from, to) : `${md.trimEnd()}${md.trim() ? "\n\n" : ""}${to}`;
      emitted.current = null;
      onChange(next);
    },
  }));

  // Ghost text.
  const clearGhost = () => {
    if (ghostTimer.current) clearTimeout(ghostTimer.current);
    ghostCtl.current?.abort();
    setGhost(null);
  };
  const atEnd = () => {
    const el = root.current;
    const sel = window.getSelection();
    if (!el || !sel || !sel.rangeCount || !sel.isCollapsed || !el.contains(sel.anchorNode)) return false;
    const r = sel.getRangeAt(0).cloneRange();
    r.selectNodeContents(el);
    r.setStart(sel.anchorNode!, sel.anchorOffset);
    return r.toString().replace(/\s+/g, "") === "";
  };
  const scheduleGhost = () => {
    clearGhost();
    if (!suggestNext) return;
    ghostTimer.current = setTimeout(async () => {
      if (!atEnd()) return;
      const ctl = (ghostCtl.current = new AbortController());
      try {
        const text = await suggestNext(emitted.current ?? "", { signal: ctl.signal });
        if (!ctl.signal.aborted && text && atEnd()) setGhost(text);
      } catch {
        /* a failed suggestion is silent */
      }
    }, 1000);
  };
  useEffect(() => () => clearGhost(), []);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    el.querySelectorAll("[data-ghost]").forEach((n) => n.remove());
    if (!ghost) return;
    const last = el.lastElementChild;
    const span = document.createElement("span");
    span.setAttribute("data-ghost", "");
    span.setAttribute("contenteditable", "false");
    span.className = "text-muted-foreground/60";
    span.textContent = (/\s$/.test(el.textContent ?? "") ? "" : " ") + ghost;
    (last && last.tagName !== "UL" && last.tagName !== "OL" ? last : el).appendChild(span);
  }, [ghost]);
  const acceptGhost = (all: boolean) => {
    if (!ghost) return;
    const take = all ? ghost : (ghost.match(/^\s*\S+/) ?? [ghost])[0];
    const rest = ghost.slice(take.length);
    const el = root.current;
    el?.querySelectorAll("[data-ghost]").forEach((n) => n.remove());
    const sep = el && !/\s$/.test(el.textContent ?? "") ? " " : "";
    const last = el?.lastElementChild;
    if (last) last.append(document.createTextNode(sep + take.trimStart()));
    setGhost(rest.trim() ? rest : null);
    emit();
    placeCaretAtEnd();
  };
  const placeCaretAtEnd = () => {
    const el = root.current;
    if (!el) return;
    const r = document.createRange();
    r.selectNodeContents(el.lastElementChild ?? el);
    r.collapse(false);
    const s = window.getSelection();
    s?.removeAllRanges();
    s?.addRange(r);
  };

  // Selection and toolbar state.
  useEffect(() => {
    const on = () => {
      const el = root.current;
      const sel = window.getSelection();
      if (!el || !sel || !sel.rangeCount || !el.contains(sel.anchorNode)) return;
      onSelectionChange?.(sel.isCollapsed ? "" : sel.toString());
      const block = (sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement)?.closest("h1,h2,h3,ul,ol,blockquote,p");
      setActive({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        heading: !!block && /^H[1-3]$/.test(block.tagName),
        list: !!block?.closest("ul,ol"),
        quote: !!block?.closest("blockquote"),
      });
    };
    document.addEventListener("selectionchange", on);
    return () => document.removeEventListener("selectionchange", on);
  }, [onSelectionChange]);

  const exec = (cmd: "bold" | "italic" | "heading" | "list" | "quote") => {
    root.current?.focus();
    if (cmd === "bold" || cmd === "italic") document.execCommand(cmd);
    else if (cmd === "list") document.execCommand("insertUnorderedList");
    else if (cmd === "heading") document.execCommand("formatBlock", false, active.heading ? "p" : "h2");
    else document.execCommand("formatBlock", false, active.quote ? "p" : "blockquote");
    emit();
  };

  const onInput = () => {
    emit();
    clearGhost();
    scheduleGhost();
    if (commandsEnabled) {
      const sel = window.getSelection();
      const block = (sel?.anchorNode instanceof Element ? sel.anchorNode : sel?.anchorNode?.parentElement)?.closest("p,div");
      if (block && block !== root.current && block.textContent?.trim() === "/") {
        const r = sel!.getRangeAt(0).getBoundingClientRect();
        const h = 232;
        const y = r.bottom + 6 + h > window.innerHeight ? Math.max(8, r.top - 6 - h) : r.bottom + 6;
        setSlash({ x: Math.min(Math.max(8, r.left), window.innerWidth - 232), y });
      } else setSlash(null);
    }
  };
  const pickCommand = (c: AiCommand) => {
    const sel = window.getSelection();
    const block = (sel?.anchorNode instanceof Element ? sel.anchorNode : sel?.anchorNode?.parentElement)?.closest("p,div");
    if (block && block !== root.current) block.remove();
    setSlash(null);
    emit();
    onCommand?.(c);
  };

  const mark = hover ? marks.find((m) => m.id === hover.id) : null;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div role="toolbar" aria-label="Formatting" className="flex items-center gap-0.5">
          <Toggle size="sm" icon={<Icon d={ICONS.bold} />} aria-label="Bold" pressed={active.bold} onMouseDown={(e) => e.preventDefault()} onPressedChange={() => exec("bold")} />
          <Toggle size="sm" icon={<Icon d={ICONS.italic} />} aria-label="Italic" pressed={active.italic} onMouseDown={(e) => e.preventDefault()} onPressedChange={() => exec("italic")} />
          <Toggle size="sm" icon={<Icon d={ICONS.heading} />} aria-label="Heading" pressed={active.heading} onMouseDown={(e) => e.preventDefault()} onPressedChange={() => exec("heading")} />
          <Toggle size="sm" icon={<Icon d={ICONS.list} />} aria-label="Bulleted list" pressed={active.list} onMouseDown={(e) => e.preventDefault()} onPressedChange={() => exec("list")} />
          <Toggle size="sm" icon={<Icon d={ICONS.quote} />} aria-label="Quote" pressed={active.quote} onMouseDown={(e) => e.preventDefault()} onPressedChange={() => exec("quote")} />
        </div>
        <span className="text-[12px] text-muted-foreground tabular-nums">{countLine(value)}</span>
      </div>
      <div className="relative">
        <div className="flex flex-col rounded-[9px] bg-card text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_2px_rgb(0_0_0/0.04)] transition-[box-shadow] duration-(--su-dur) ease-(--su-ease-out) focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_18%,transparent)] dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]">
          <div className="relative">
            {empty && (
              <span aria-hidden className="pointer-events-none absolute top-4 left-5 text-[15px] text-muted-foreground">
                {placeholder}
              </span>
            )}
            <div
              ref={root}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-multiline
              aria-label={label}
              spellCheck
              tabIndex={0}
              onInput={onInput}
              onBlur={() => {
                if (underlines) rerender();
              }}
              onKeyDown={(e) => {
                if (ghost && e.key === "Tab" && !e.shiftKey) {
                  e.preventDefault();
                  acceptGhost(true);
                } else if (ghost && e.key === "ArrowRight" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  acceptGhost(false);
                } else if (ghost && e.key === "Escape") {
                  e.preventDefault();
                  clearGhost();
                } else if (slash && e.key === "Escape") setSlash(null);
              }}
              onMouseOver={(e) => {
                const m = (e.target as HTMLElement).closest<HTMLElement>("[data-mark]");
                if (hoverTimer.current) clearTimeout(hoverTimer.current);
                if (m) {
                  const r = m.getBoundingClientRect();
                  setHover({ id: m.dataset.mark!, x: r.left, y: r.bottom + 6 });
                } else hoverTimer.current = setTimeout(() => setHover(null), 250);
              }}
              onMouseLeave={() => {
                hoverTimer.current = setTimeout(() => setHover(null), 250);
              }}
              className={cn("min-h-[22rem] overflow-y-auto px-5 py-4 text-[15px] leading-[1.68] outline-none", PROSE)}
            />
          </div>
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          {ghost ? `Suggestion: ${ghost}. Press Tab to accept, Control or Command plus Right Arrow to accept a word, Escape to dismiss.` : ""}
        </span>
      </div>
      {typeof document !== "undefined" &&
        slash &&
        createPortal(
          <ul role="menu" aria-label="AI commands" style={{ left: slash.x, top: slash.y }} className="fixed z-50 flex w-56 flex-col gap-0.5 rounded-xl border bg-popover p-1 text-[13px] text-popover-foreground shadow-lg">
            {AI_COMMANDS.map((c) => (
              <li key={c.id}>
                <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => pickCommand(c.id)} className={cn("flex w-full flex-col rounded-lg px-2.5 py-1.5 text-left hover:bg-muted", focusRing)}>
                  <span className="font-medium">{c.label}</span>
                  <span className="text-[11.5px] text-muted-foreground">{c.hint}</span>
                </button>
              </li>
            ))}
          </ul>,
          document.body,
        )}
      {typeof document !== "undefined" &&
        mark &&
        hover &&
        createPortal(
          <div
            role="tooltip"
            style={{ left: hover.x, top: hover.y }}
            onMouseEnter={() => hoverTimer.current && clearTimeout(hoverTimer.current)}
            onMouseLeave={() => setHover(null)}
            className="fixed z-50 flex w-64 flex-col gap-2 rounded-xl border bg-popover p-3 text-[12.5px] text-popover-foreground shadow-lg"
          >
            <p>{mark.reason}</p>
            {(mark.kind === "repeat" || mark.fixLabel) && (
              <Button
                size="xs"
                variant="secondary"
                onClick={() => {
                  const md = emitted.current ?? value;
                  const target = mark.kind === "repeat" ? mark.text : mark.text;
                  emitted.current = null;
                  onChange(replaceFirst(md, target, mark.replacement));
                  setHover(null);
                }}
              >
                {mark.fixLabel}
              </Button>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
});
