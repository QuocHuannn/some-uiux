import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import { isValidElement, type ReactElement } from "react";
import { slugify } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { cn } from "@/lib/some-uiux/utils";

const text = (children: unknown): string => (typeof children === "string" ? children : Array.isArray(children) ? children.map(text).join("") : "");

/**
 * A fenced block whose first line is a path comment (`// lib/run-stream.ts`, `# scripts/setup.sh`) shows that path as
 * its title. Anything after a colon on that line (`// lib/run-stream.ts: server side`) stays as the first comment line.
 */
const PATH_LINE = /^\s*(\/\/|#)\s*((?:[\w@.[\]-]+\/)*[\w@.[\]-]+\.[A-Za-z0-9]+)\s*(?::\s*(.*?))?\s*$/;

function splitTitle(code: string): { filename?: string; code: string } {
  const nl = code.indexOf("\n");
  const m = PATH_LINE.exec(nl < 0 ? code : code.slice(0, nl));
  if (!m) return { code };
  const rest = nl < 0 ? "" : code.slice(nl + 1);
  return { filename: m[2], code: m[3] ? `${m[1]} ${m[3]}\n${rest}` : rest };
}

/** Longer blocks fold past this many lines behind "Show N more lines"; shorter ones show whole. */
const FOLD_FROM = 40;
const FOLD_AT = 28;

/** Element styles for the prose pages (content/pages/*.mdx). */
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    h2: ({ children, className, ...p }) => (
      <h2 id={slugify(text(children))} className={cn("mt-12 scroll-mt-24 text-[22px] font-semibold tracking-[-0.01em] first:mt-2", className)} {...p}>
        {children}
      </h2>
    ),
    h3: ({ children, className, ...p }) => (
      <h3 id={slugify(text(children))} className={cn("mt-8 scroll-mt-24 text-[17px] font-semibold tracking-tight", className)} {...p}>
        {children}
      </h3>
    ),
    p: ({ className, ...p }) => <p className={cn("my-4 text-[15px] leading-7", className)} {...p} />,
    ul: ({ className, ...p }) => <ul className={cn("my-4 list-disc pl-5 text-[15px] leading-7 marker:text-muted-foreground", className)} {...p} />,
    ol: ({ className, ...p }) => <ol className={cn("my-4 list-decimal pl-5 text-[15px] leading-7 marker:text-muted-foreground", className)} {...p} />,
    a: ({ href = "", className, ...p }) =>
      href.startsWith("/") ? <Link href={href} className={cn("underline underline-offset-2", className)} {...p} /> : <a href={href} className={cn("underline underline-offset-2", className)} {...p} />,
    code: ({ className, ...p }) => <code className={cn("rounded bg-muted box-decoration-clone px-1 py-px font-mono text-[0.88em] break-words", className)} {...p} />,
    // Fenced code: the kit's CodeBlock (colours, Copy, wrap toggle; focusable so a long line scrolls by keyboard).
    pre: ({ children, className, ...p }) => {
      const inner = isValidElement(children) ? (children as ReactElement<{ className?: string; children?: unknown }>).props : undefined;
      const raw = inner && text(inner.children);
      if (!raw)
        return (
          <pre tabIndex={0} className={cn("my-5 overflow-x-auto rounded-xl border bg-card p-4 font-mono text-[12.5px] leading-relaxed focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring", className)} {...p}>
            {children}
          </pre>
        );
      const language = /language-(\S+)/.exec(inner.className ?? "")?.[1];
      const { filename, code } = splitTitle(raw);
      const lines = code.trimEnd().split("\n").length;
      return (
        <div className="my-5">
          <CodeBlock code={code} language={language} filename={filename} collapseAfter={lines > FOLD_FROM ? FOLD_AT : undefined} />
        </div>
      );
    },
    ...components,
  };
}
