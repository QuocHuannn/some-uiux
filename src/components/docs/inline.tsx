import type { ReactNode } from "react";
import { NextLink } from "./next-link";

const TOKEN = /(`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

/** The small inline markdown the captured pages use: `code` and [text](/docs/slug) links. */
export function Inline({ text }: { text: string }): ReactNode {
  return text.split(TOKEN).map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2)
      return (
        // A short piece of code stays on one line; a long one may break.
        <code key={i} className={`rounded bg-(--site-wash) box-decoration-clone px-1 py-px font-mono text-[0.88em] ${part.length <= 28 ? "whitespace-nowrap" : "break-words"}`}>
          {part.slice(1, -1)}
        </code>
      );
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const external = /^https?:/.test(link[2]);
      return external ? (
        <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer">
          {link[1]}
        </a>
      ) : (
        <NextLink key={i} href={link[2]}>
          {link[1]}
        </NextLink>
      );
    }
    return part;
  });
}
