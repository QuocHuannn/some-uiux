"use client";
/** @registry name="markdown-stream" type="ui" title="Markdown Stream" description="Renders the markdown a model writes, as it streams: headings, lists with task boxes, quotes, tables, fenced code in a Code Block and safe links. No dependency, no raw HTML, and no flicker while tokens arrive." */
/* Adapted from ibelick/prompt-kit (MIT, © 2025 Julien Thibeaut) components/prompt-kit/markdown.tsx @5a94966. */

import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { CodeBlock, type CodeBlockProps } from "../code-block/code-block";
import { holdBack, parseBlocks, parseInline, type MdAlign, type MdBlock, type MdInline } from "./markdown-stream-utils";

export type { MdAlign, MdBlock, MdInline, MdListItem } from "./markdown-stream-utils";
export { parseBlocks, parseInline, holdBack } from "./markdown-stream-utils";

export interface MarkdownStreamProps {
  /** The markdown. While `streaming` it may grow on every token. */
  text: string;
  /** The text is still arriving: half-typed markers are held back for a moment, unclosed ones run to the end, and a caret follows the last word. */
  streaming?: boolean;
  /** Show the caret while streaming. Default true. */
  caret?: boolean;
  /** Render fenced code yourself (e.g. with Shiki). Default: the kit's Code Block. `open` is true while the fence is still streaming. */
  renderCode?: (code: string, language: string | undefined, open: boolean) => ReactNode;
  /** Props for the default Code Block, e.g. `{ lineNumbers: true, collapseAfter: 20 }`. */
  codeProps?: Omit<CodeBlockProps, "code" | "language">;
  /** Allow-list for link targets. Default: the kit's safeHref (web, mail, phone, same-site paths, fragments). */
  safeLink?: (href: string) => string | undefined;
  /** Open web links in a new tab. Default true. */
  external?: boolean;
  className?: string;
  "aria-label"?: string;
}

interface Ctx {
  safe: (href: string) => string | undefined;
  renderCode?: MarkdownStreamProps["renderCode"];
  codeProps?: MarkdownStreamProps["codeProps"];
  external: boolean;
}

const HEADING: Record<number, string> = {
  1: "text-[20px] font-semibold leading-tight tracking-tight",
  2: "text-[17px] font-semibold leading-snug tracking-tight",
  3: "text-[15px] font-semibold leading-snug",
  4: "text-[14px] font-semibold",
  5: "text-[13.5px] font-semibold",
  6: "text-[13px] font-semibold text-muted-foreground",
};

const Caret = () => (
  <span aria-hidden="true" className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] rounded-full bg-[color:var(--su-accent,var(--primary))] motion-safe:animate-pulse" />
);

function Inline({ nodes, ctx }: { nodes: MdInline[]; ctx: Ctx }): ReactNode {
  return nodes.map((n, i) => {
    switch (n.t) {
      case "text":
        return n.v;
      case "br":
        return <br key={i} />;
      case "code":
        return (
          <code key={i} className="rounded-[5px] bg-muted px-1 py-px font-mono text-[0.88em] text-foreground [overflow-wrap:anywhere]">
            {n.v}
          </code>
        );
      case "strong":
        return (
          <strong key={i} className="font-semibold text-foreground">
            <Inline nodes={n.c} ctx={ctx} />
          </strong>
        );
      case "em":
        return (
          <em key={i} className="italic">
            <Inline nodes={n.c} ctx={ctx} />
          </em>
        );
      case "del":
        return (
          <del key={i} className="text-muted-foreground decoration-muted-foreground/70">
            <Inline nodes={n.c} ctx={ctx} />
          </del>
        );
      case "link": {
        if (!n.href) return <Inline key={i} nodes={n.c} ctx={ctx} />;
        const away = ctx.external && /^https?:/i.test(n.href);
        return (
          <a
            key={i}
            href={n.href}
            target={away ? "_blank" : undefined}
            rel={away ? "noreferrer noopener" : undefined}
            className={cn(
              "rounded-[3px] font-medium text-[color:var(--su-accent,var(--primary))] underline decoration-[color-mix(in_srgb,currentColor_35%,transparent)] decoration-1 underline-offset-[3px] transition-[text-decoration-color] duration-(--su-dur-fast) hover:decoration-current [overflow-wrap:anywhere]",
              focusRing,
            )}
          >
            <Inline nodes={n.c} ctx={ctx} />
            {away && <span className="sr-only"> (opens in a new tab)</span>}
          </a>
        );
      }
    }
  });
}

/** Text of a block: inline markdown, with the caret after the last word when this is the streaming end. */
function Text({ text, tail, caret, ctx }: { text: string; tail: boolean; caret: boolean; ctx: Ctx }) {
  const nodes = useMemo(() => parseInline(text, tail, ctx.safe), [text, tail, ctx.safe]);
  return (
    <>
      <Inline nodes={nodes} ctx={ctx} />
      {caret && <Caret />}
    </>
  );
}

/** Scrolls sideways on narrow screens; takes a tab stop only while it actually scrolls, so it can be read by keyboard. */
function TableScroll({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      role={scrolls ? "region" : undefined}
      aria-label={scrolls ? label : undefined}
      tabIndex={scrolls ? 0 : undefined}
      className={cn("su-scroll overflow-x-auto rounded-[10px] border border-border", focusRing, "focus-visible:outline-offset-1")}
    >
      {children}
    </div>
  );
}

const ALIGN: Record<Exclude<MdAlign, null>, CSSProperties> = { left: { textAlign: "left" }, center: { textAlign: "center" }, right: { textAlign: "right" } };

/** `depth` counts the bullet lists around a block, for disc, circle, square markers. */
function Block({ block, tail, caret, ctx, depth = 0 }: { block: MdBlock; tail: boolean; caret: boolean; ctx: Ctx; depth?: number }): ReactNode {
  switch (block.t) {
    case "heading": {
      const H = `h${block.level}` as "h2";
      return (
        <H className={cn("text-foreground", HEADING[block.level])}>
          <Text text={block.text} tail={tail} caret={caret} ctx={ctx} />
        </H>
      );
    }
    case "p":
      return (
        <p>
          <Text text={block.text} tail={tail} caret={caret} ctx={ctx} />
        </p>
      );
    case "hr":
      return <hr className="my-1 border-border" />;
    case "code":
      return ctx.renderCode ? (
        ctx.renderCode(block.code, block.lang, block.open && tail)
      ) : (
        <CodeBlock code={block.code} language={block.lang} follow={block.open && tail} {...ctx.codeProps} className={cn("text-left", ctx.codeProps?.className)} />
      );
    case "quote":
      return (
        <blockquote className="space-y-2 border-l-2 border-border pl-3.5 text-muted-foreground [&_strong]:text-muted-foreground">
          <Blocks blocks={block.blocks} tail={tail} caret={caret} ctx={ctx} depth={depth} />
        </blockquote>
      );
    case "list": {
      const L = block.ordered ? "ol" : "ul";
      const marker = block.ordered ? "list-decimal" : (["list-disc", "list-[circle]", "list-[square]"] as const)[depth % 3];
      return (
        <L start={block.ordered && block.start !== 1 ? block.start : undefined} className={cn("pl-5 marker:text-muted-foreground", marker, block.ordered && "marker:tabular-nums", block.loose ? "space-y-2" : "space-y-1")}>
          {block.items.map((item, i) => {
            const last = i === block.items.length - 1;
            return (
              <li key={i} className={cn("pl-1", item.checked !== null && "relative list-none")}>
                {item.checked !== null && (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-[0.32em] -left-[1.05rem] grid size-[15px] place-items-center rounded-[4px] border",
                        item.checked ? "border-foreground bg-foreground text-background" : "border-[color-mix(in_srgb,var(--foreground)_28%,transparent)] bg-background",
                      )}
                    >
                      {item.checked && (
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-[11px]">
                          <path d="M3.5 8.5l3 3 6-7" />
                        </svg>
                      )}
                    </span>
                    <span className="sr-only">{item.checked ? "Done: " : "To do: "}</span>
                  </>
                )}
                <div className={block.loose ? "space-y-2" : "space-y-1"}>
                  <Blocks blocks={item.blocks} tail={tail && last} caret={caret && last} ctx={ctx} depth={block.ordered ? depth : depth + 1} />
                </div>
              </li>
            );
          })}
        </L>
      );
    }
    case "table":
      return (
        <TableScroll label={block.head.join(", ") || "Table"}>
          <table className="w-full border-collapse text-[13px] leading-normal">
            <thead className="bg-muted/50">
              <tr>
                {block.head.map((h, c) => (
                  <th key={c} scope="col" style={block.align[c] ? ALIGN[block.align[c]!] : undefined} className="border-b border-border px-3 py-2 text-left font-medium whitespace-nowrap text-foreground">
                    <Text text={h} tail={false} caret={false} ctx={ctx} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r} className="[&:not(:last-child)>td]:border-b">
                  {row.map((cell, c) => (
                    <td key={c} style={block.align[c] ? ALIGN[block.align[c]!] : undefined} className="border-border px-3 py-2 align-top tabular-nums">
                      <Text text={cell} tail={tail && r === block.rows.length - 1} caret={false} ctx={ctx} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      );
  }
}

function Blocks({ blocks, tail, caret, ctx, depth }: { blocks: MdBlock[]; tail: boolean; caret: boolean; ctx: Ctx; depth: number }) {
  return blocks.map((b, i) => {
    const last = i === blocks.length - 1;
    return <Block key={i} block={b} tail={tail && last} caret={caret && last} ctx={ctx} depth={depth} />;
  });
}

/**
 * One top-level block. Memoised on its source, so while a reply streams only the block at the end re-renders;
 * finished blocks above it keep their DOM (no flicker, text selection survives). A block that appears while
 * streaming fades in from 35% instead of popping.
 */
const TopBlock = memo(
  function TopBlock({ block, tail, caret, ctx, fade }: { block: MdBlock; tail: boolean; caret: boolean; ctx: Ctx; fade: boolean }) {
    const [enter] = useState(fade);
    return (
      <div data-md-block={block.t} className={cn("min-w-0", enter && "animate-[su-fade-in_var(--su-dur-slow)_var(--su-ease-out)]", block.t === "heading" && "[&:not(:first-child)]:pt-2")}>
        <Block block={block} tail={tail} caret={caret} ctx={ctx} />
      </div>
    );
  },
  (a, b) => a.block.raw === b.block.raw && a.block.t === b.block.t && a.tail === b.tail && a.caret === b.caret && a.ctx === b.ctx,
);

/**
 * Markdown as a model writes it, rendered while it streams in. Zero dependencies: a small parser covers
 * headings, paragraphs, emphasis, inline and fenced code, nested and task lists, quotes, tables, rules and links.
 * Raw HTML is shown as text and links go through an allow-list, so model output cannot inject markup.
 */
export function MarkdownStream({ text, streaming = false, caret = true, renderCode, codeProps, safeLink = safeHref, external = true, className, "aria-label": ariaLabel }: MarkdownStreamProps) {
  const shown = streaming ? holdBack(text) : text;
  const blocks = useMemo(() => parseBlocks(shown), [shown]);
  const ctx = useMemo<Ctx>(() => ({ safe: safeLink, renderCode, codeProps, external }), [safeLink, renderCode, codeProps, external]);
  const last = blocks[blocks.length - 1];
  const showCaret = streaming && caret && last !== undefined && (last.t === "p" || last.t === "heading" || last.t === "list" || last.t === "quote");
  return (
    <div
      data-slot="markdown-stream"
      role={ariaLabel ? "group" : undefined}
      aria-label={ariaLabel}
      aria-busy={streaming || undefined}
      className={cn("min-w-0 space-y-3 text-[14px] leading-[1.65] break-words text-foreground/90", className)}
    >
      {blocks.map((b, i) => {
        const isLast = i === blocks.length - 1;
        return <TopBlock key={i} block={b} tail={streaming && isLast} caret={showCaret && isLast} ctx={ctx} fade={streaming} />;
      })}
      {streaming && caret && blocks.length === 0 && (
        <p>
          <Caret />
        </p>
      )}
    </div>
  );
}

export default MarkdownStream;
