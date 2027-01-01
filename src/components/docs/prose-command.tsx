"use client";

import { Fragment } from "react";
import { PACKAGE_MANAGERS, runWith } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { Icon } from "@/components/site/icons";
import { toast } from "@/components/site/toast";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { choosePackageManager, usePackageManager } from "./package-manager";

/** A command to run with a package manager's runner (`shadcn@latest add …`), to read and to copy. Free, no account. */
export function ProseCommand({ command }: { command: string }) {
  const pm = usePackageManager();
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
    choosePackageManager(to);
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
              onClick={() => choosePackageManager(p)}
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
