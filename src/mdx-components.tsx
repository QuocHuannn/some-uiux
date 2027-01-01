import type { MDXComponents } from "mdx/types";
import { isValidElement, type ReactElement } from "react";
import { NextLink } from "@/components/docs/next-link";
import { ProseCode } from "@/components/docs/prose-blocks";
import { slugify } from "@/components/ui/some-uiux/blocks/docs/docs-utils";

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

/** The elements of the prose pages (content/pages/*.mdx). Their looks are `.site-prose` in src/components/docs/docs.css. */
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    h2: ({ children, ...p }) => (
      <h2 id={slugify(text(children))} {...p}>
        {children}
      </h2>
    ),
    h3: ({ children, ...p }) => (
      <h3 id={slugify(text(children))} {...p}>
        {children}
      </h3>
    ),
    a: ({ href = "", ...p }) => (href.startsWith("/") ? <NextLink href={href} {...p} /> : <a href={href} {...p} />),
    // A short word of code (`--primary`) never breaks at its hyphens; a long path may.
    code: (p) => <code data-whole={typeof p.children === "string" && p.children.length <= 28 ? "" : undefined} {...p} />,
    // Fenced code: the kit's CodeBlock (colours, Copy, wrap toggle; focusable so a long line scrolls by keyboard).
    pre: ({ children, ...p }) => {
      const inner = isValidElement(children) ? (children as ReactElement<{ className?: string; children?: unknown }>).props : undefined;
      const raw = inner && text(inner.children);
      if (!raw)
        return (
          <pre tabIndex={0} {...p}>
            {children}
          </pre>
        );
      const language = /language-(\S+)/.exec(inner.className ?? "")?.[1];
      const { filename, code } = splitTitle(raw);
      const lines = code.trimEnd().split("\n").length;
      return <ProseCode code={code} language={language} filename={filename} collapseAfter={lines > FOLD_FROM ? FOLD_AT : undefined} />;
    },
    ...components,
  };
}
