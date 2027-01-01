"use client";

import { TOKEN_CLASS, tokenize } from "@/components/ui/some-uiux/code-block/code-block-utils";

/** Highlighted code, as lines. Its own chunk: most visitors never open it. */
export function CodeView({ code, label }: { code: string; label: string }) {
  return (
    // Scrolls both ways, so it takes the focus.
    <pre tabIndex={0} aria-label={label} className="ip-pre">
      {tokenize(code, "tsx").map((line, i) => (
        <div key={i}>{line.map((t, k) => (t.kind === "plain" || t.kind === "inserted" || t.kind === "deleted" ? t.text : <span key={k} className={TOKEN_CLASS[t.kind]}>{t.text}</span>))}</div>
      ))}
    </pre>
  );
}
