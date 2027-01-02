"use client";

import { useState } from "react";
import { useCodeGate } from "@/components/auth/code-gate";
import { Icon } from "@/components/site/icons";
import { explainFailure, retryable, useLazyPart } from "@/components/site/lazy-part";
import { toast } from "@/components/site/toast";
import type { Brings } from "@/lib/brings";
import { installCommand } from "@/lib/handoff";
import { hit } from "@/lib/hits";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { CommandText } from "./command-text";
import { NextLink } from "./next-link";
import { choosePackageManager, usePackageManager } from "./package-manager";

const RUN = { npm: "npx", pnpm: "pnpm dlx", yarn: "yarn dlx", bun: "bunx --bun" };
const ADD = { npm: "npm install", pnpm: "pnpm add", yarn: "yarn add", bun: "bun add" };
type Pm = keyof typeof RUN;
const PMS = Object.keys(RUN) as Pm[];
/** How many files the list shows before "All 33 files". */
const SHOWN = 5;
const loadCode = retryable(() => import("@/components/site/code-sheet").then((m) => m.CodeSheet));

/** The command for each package manager, and what it puts into the project: files (each opens), kit items, packages. */
export function InstallBlock({ title, brings: { name, files, items, packages } }: { title: string; brings: Brings }) {
  const pm = usePackageManager();
  const [named, setNamed] = useState(false);
  const [all, setAll] = useState(files.length <= SHOWN + 1);
  const [file, setFile] = useState<string | null>(null);
  const { view, locked } = useCodeGate();
  const Code = useLazyPart(loadCode, file !== null);
  const why = Code.failed && explainFailure(Code.failed, "The code", Code.retry);
  const command = installCommand(name).replace(/^npx/, RUN[pm]).replace(/\S+$/, (url) => (named ? `@some-uiux/${name}` : url));
  const copy = (text: string, done: string, count = false) =>
    writeClipboard(text).then(
      () => {
        if (count) hit({ type: "item_command", key: name });
        toast(done);
      },
      () => toast("Could not copy: the browser blocked the clipboard"),
    );
  return (
    <div className="ip-install">
      <div className="ip-command">
        <div className="ip-choice" role="group" aria-label="Package manager">
          {PMS.map((p) => (
            <button key={p} type="button" aria-pressed={p === pm} onClick={() => choosePackageManager(p)}>
              {p}
            </button>
          ))}
          <button type="button" aria-pressed={named} onClick={() => setNamed((v) => !v)}>
            Short name
          </button>
        </div>
        <code>
          <CommandText text={command} />
        </code>
        <button type="button" className="site-btn" onClick={() => void copy(command, "Command copied. Run it in your project.", true)}>
          <Icon name="copy" />
          Copy
        </button>
        {named && (
          <p>
            Works once the registry is in your <code>components.json</code>: <NextLink href="/docs/ai-and-mcp">how to add it</NextLink>.
          </p>
        )}
      </div>
      <div className="ip-brings">
        <div>
          <h3>
            {files.length} {files.length === 1 ? "file" : "files"}, {files.reduce((n, f) => n + f.lines, 0).toLocaleString("en")} lines
          </h3>
          <ul className="ip-files">
            {(all ? files : files.slice(0, SHOWN)).map((f) => (
              <li key={`${f.dir}/${f.base}`}>
                <button type="button" aria-haspopup="dialog" onClick={() => void view(() => setFile(f.base))}>
                  <span>
                    <b>{f.base}</b>
                    <span>{f.dir}</span>
                  </span>
                  <span>
                    {f.lines}
                    <span className="sr-only"> lines</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {!all && (
            <button type="button" className="site-link" onClick={() => setAll(true)}>
              All {files.length} files
            </button>
          )}
        </div>
        {items.length > 0 && (
          <div>
            <h3>Builds on</h3>
            <ul className="ip-chips">
              {items.map((i) => (
                <li key={i.title}>{i.slug ? <NextLink href={`/docs/${i.slug}`}>{i.title}</NextLink> : <span>{i.title}</span>}</li>
              ))}
            </ul>
            <p>The command brings {items.length === 1 ? "it" : "them"} along.</p>
          </div>
        )}
        <div>
          <h3>Packages</h3>
          {packages.length > 0 ? (
            <>
              <ul className="ip-chips">
                {packages.map((p) => (
                  <li key={p}>
                    <code>{p}</code>
                  </li>
                ))}
              </ul>
              <button type="button" className="site-link" onClick={() => void copy(`${ADD[pm]} ${packages.join(" ")}`, "Install line for the packages copied")}>
                Copy {ADD[pm]}
              </button>
            </>
          ) : (
            <p>None of its own.</p>
          )}
        </div>
      </div>
      {locked && <p className="ip-note">The command and the prompt are free to copy, without an account. Reading or copying the code on this page asks for a free one.</p>}
      {file !== null && Code.View && <Code.View name={name} title={title} start={file} onClose={() => setFile(null)} />}
      {file !== null && why && (
        <p role="alert">
          {why.text}{" "}
          <button type="button" className="site-link" onClick={why.act}>
            {why.label}
          </button>
        </p>
      )}
    </div>
  );
}
