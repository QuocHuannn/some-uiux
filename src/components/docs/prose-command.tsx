"use client";

import { Fragment, useSyncExternalStore } from "react";
import { PACKAGE_MANAGERS, runWith, type PackageManager } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { Icon } from "@/components/site/icons";
import { toast } from "@/components/site/toast";
import { writeClipboard } from "@/lib/some-uiux/utils";

/** The package manager the reader picked: one choice for every command of the docs, kept in the browser. */
const KEY = "su-pm";
const listeners = new Set<() => void>();
let chosen: PackageManager | undefined;
function current(): PackageManager {
  if (!chosen) {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(KEY);
    } catch {
      /* storage blocked: npm */
    }
    chosen = PACKAGE_MANAGERS.find((p) => p === saved) ?? "npm";
  }
  return chosen;
}
function choose(pm: PackageManager) {
  chosen = pm;
  try {
    localStorage.setItem(KEY, pm);
  } catch {
    /* kept for this page only */
  }
  for (const l of listeners) l();
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** A command to run with a package manager's runner (`shadcn@latest add …`), to read and to copy. Free, no account. */
export function ProseCommand({ command }: { command: string }) {
  const pm = useSyncExternalStore(subscribe, current, () => "npm" as const);
  const line = runWith(pm, command);
  const copy = async () => {
    try {
      await writeClipboard(line);
      toast("Command copied. Run it in your project.");
    } catch {
      toast("Could not copy: the browser blocked the clipboard");
    }
  };
  const step = (by: number, el: HTMLElement) => {
    const to = PACKAGE_MANAGERS[(PACKAGE_MANAGERS.indexOf(pm) + by + PACKAGE_MANAGERS.length) % PACKAGE_MANAGERS.length];
    choose(to);
    el.parentElement?.querySelector<HTMLElement>(`[data-pm="${to}"]`)?.focus();
  };
  return (
    <div className="site-cmd">
      <div>
        <div role="radiogroup" aria-label="Package manager">
          {PACKAGE_MANAGERS.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              data-pm={p}
              aria-checked={p === pm}
              tabIndex={p === pm ? 0 : -1}
              onClick={() => choose(p)}
              onKeyDown={(e) => {
                const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
                if (!by) return;
                e.preventDefault();
                step(by, e.currentTarget);
              }}
            >
              {p}
            </button>
          ))}
        </div>
        <button type="button" className="site-btn" onClick={() => void copy()} aria-label="Copy command">
          <Icon name="copy" />
          Copy
        </button>
      </div>
      <pre>
        {/* A flag stays whole at the end of a line (a break after its hyphens reads as another flag); a long address may break. */}
        <code>
          {line.split(" ").map((word, i) => (
            <Fragment key={i}>
              {i > 0 && " "}
              <span className={word.length < 30 ? "whitespace-nowrap" : undefined}>{word}</span>
            </Fragment>
          ))}
        </code>
      </pre>
    </div>
  );
}
