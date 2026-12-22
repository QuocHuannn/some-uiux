import Link from "next/link";
import type { ReactNode } from "react";

const TOKEN = /(`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

/** The small inline markdown the captured pages use: `code` and [text](/docs/slug) links. */
export function Inline({ text }: { text: string }): ReactNode {
  return text.split(TOKEN).map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2)
      return (
        <code key={i} className="rounded bg-muted box-decoration-clone px-1 py-px font-mono text-[0.88em] break-words">
          {part.slice(1, -1)}
        </code>
      );
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const external = /^https?:/.test(link[2]);
      return external ? (
        <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
          {link[1]}
        </a>
      ) : (
        <Link key={i} href={link[2]} className="underline underline-offset-2 hover:text-foreground">
          {link[1]}
        </Link>
      );
    }
    return part;
  });
}
