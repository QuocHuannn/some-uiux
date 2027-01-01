"use client";

import { useEffect, useState } from "react";
import { useCodeGate } from "@/components/auth/code-gate";
import { TOKEN_CLASS, tokenize } from "@/components/ui/some-uiux/code-block/code-block-utils";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { Icon } from "./icons";
import { Sheet } from "./sheet";
import { toast } from "./toast";

interface File {
  path: string;
  content: string;
}

/** An item's files as the command would bring them (/r/<name>.json), one at a time, each with a copy button. */
export function CodeSheet({ name, title, start, onClose }: { name: string; title: string; /** The file to open at, by its base name: "gift-unwrap.tsx". */ start?: string; onClose: () => void }) {
  const [files, setFiles] = useState<File[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [chosen, setAt] = useState<number | null>(null);
  const { run } = useCodeGate({ item: name, kind: "file" });
  useEffect(() => {
    if (files || failed) return;
    let live = true;
    fetch(`/r/${name}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<{ files: { path: string; content?: string }[] }>) : Promise.reject(new Error(String(r.status)))))
      .then(
        (d) => live && setFiles(d.files.flatMap((f) => (f.content === undefined ? [] : [{ path: f.path, content: f.content }]))),
        () => live && setFailed(true),
      );
    return () => {
      live = false;
    };
  }, [name, files, failed]);
  const base = (p: string) => p.split("/").pop()!;
  const at = chosen ?? Math.max(0, files?.findIndex((f) => base(f.path) === start) ?? 0);
  const file = files?.[at];
  return (
    <Sheet label={`The code of ${title}`} className="site-code" onClose={onClose}>
      <header>
        <h2 className="min-w-0 flex-1 truncate text-[22px] font-[640] [font-stretch:88%]">{title}</h2>
        <button
          type="button"
          className="site-btn"
          disabled={!file}
          onClick={() =>
            void run(async () => {
              await writeClipboard(file!.content);
              toast(`${base(file!.path)} copied`);
            }).catch(() => toast("Could not copy: the browser blocked the clipboard"))
          }
        >
          <Icon name="copy" />
          Copy file
        </button>
        <button type="button" className="site-ib" aria-label="Close the code" data-first="" onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      {files && files.length > 1 && (
        <div className="site-choices mx-0! px-5! pb-2! flex-none" role="group" aria-label="Files">
          {files.map((f, i) => (
            <button key={f.path} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
              {base(f.path)}
            </button>
          ))}
        </div>
      )}
      {file ? (
        // Scrolls sideways and down, so it takes the focus.
        <pre key={file.path} tabIndex={0} aria-label={base(file.path)}>
          {tokenize(file.content, /\.css$/.test(file.path) ? "css" : "tsx").map((line, i) => (
            <div key={i} className="min-h-[1.6em]">
              {line.map((t, k) => (t.kind === "plain" || t.kind === "inserted" || t.kind === "deleted" ? t.text : <span key={k} className={TOKEN_CLASS[t.kind]}>{t.text}</span>))}
            </div>
          ))}
        </pre>
      ) : (
        <div className="flex flex-col items-start gap-3 px-5 py-4">
          <p role="status">{failed ? "The code could not load. Check your connection, then try again." : "Loading the code…"}</p>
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
