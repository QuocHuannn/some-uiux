"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { Sheet } from "./sheet";

/** The whole prompt of an item, to read before it is copied. `src`: its file (promptPath). */
export function PromptSheet({ src, title, onCopy, onClose }: { src: string; title: string; onCopy: () => void; onClose: () => void }) {
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (text !== null || failed) return;
    let live = true;
    fetch(src)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then(
        (t) => live && setText(t),
        () => live && setFailed(true),
      );
    return () => {
      live = false;
    };
  }, [src, text, failed]);
  return (
    <Sheet label={`The prompt for ${title}`} className="site-code" onClose={onClose}>
      <header>
        <h2 className="min-w-0 flex-1 truncate text-[22px] font-[640] [font-stretch:88%]">Prompt for {title}</h2>
        <button type="button" className="site-btn" data-fill="" disabled={text === null} onClick={onCopy}>
          <Icon name="copy" />
          Copy prompt
        </button>
        <button type="button" className="site-ib" aria-label="Close the prompt" data-first="" onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      {text !== null ? (
        // Scrolls, so it takes the focus.
        <pre tabIndex={0} aria-label={`The prompt for ${title}`} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          {text}
        </pre>
      ) : (
        <div className="flex flex-col items-start gap-3 px-5 py-4">
          <p role="status">{failed ? "The prompt could not load. Check your connection, then try again." : "Loading the prompt…"}</p>
          {failed && (
            <button type="button" className="site-btn" onClick={() => setFailed(false)}>
              Try again
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}
