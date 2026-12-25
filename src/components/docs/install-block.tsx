"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CodeGate, useCodeGate } from "@/components/auth/code-gate";
import { DocsInstall } from "@/components/ui/some-uiux/blocks/docs/docs-install";
import { manualPlan, runWith, type PackageManager } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { hit } from "@/lib/hits";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";

const PMS: PackageManager[] = ["npm", "pnpm", "yarn", "bun"];

/** CLI tabs (npm / pnpm / yarn / bun / shadcn) and a Manual tab that reads the built /r/<name>.json. */
export function InstallBlock({ name, siteUrl }: { name: string; siteUrl: string }) {
  const url = `${siteUrl}/r/${name}.json`;
  const manual = useCallback(async () => {
    const res = await fetch(`/r/${name}.json`);
    if (!res.ok) throw new Error(String(res.status));
    return manualPlan(await res.json());
  }, [name]);
  // The Manual tab (the item's files) and the agent prompt need an account once the gate is on; the CLI commands stay
  // free. Opening Manual signed out brings up the sign-in dialog, and a reader who signs out there is back on CLI.
  const [tab, setTab] = useState("cli");
  const { view, locked } = useCodeGate();
  return (
    <CodeGate item={name} kind="file" match='[data-copy="file"]'>
      <CodeGate item={name} kind="prompt" match='[data-copy="prompt"]'>
        <span className="contents" onClickCapture={(e) => e.target instanceof Element && e.target.closest('[data-copy="command"]') && hit({ type: "item_command", key: name })}>
          <DocsInstall
            targets={[url]}
            commands={Object.fromEntries(PMS.map((pm) => [pm, runWith(pm, `shadcn@latest add ${url}`)]))}
            alt={{ label: "shadcn", command: `npx shadcn@latest add @some-uiux/${name}` }}
            manual={manual}
            tab={locked ? "cli" : tab}
            onTabChange={(t) => (t === "manual" ? void view(() => setTab(t)) : setTab(t))}
            // A phone column is narrower than the command: wrap it at its spaces rather than hide its end.
            wrapCommand
          />
        </span>
        {locked && (
          <p className="mt-2 text-[13px] text-muted-foreground">
            The install command is free to copy and run, no account needed. Reading or copying the source on this page takes a free one.
          </p>
        )}
      </CodeGate>
    </CodeGate>
  );
}

/**
 * The npm install command as one chip under a page's title: the whole chip copies it. The URL may be cut short on a
 * narrow screen; the copied text is always whole. The Installation section keeps the other package managers.
 */
export function InstallChip({ name, siteUrl, className }: { name: string; siteUrl: string; className?: string }) {
  const command = `npx shadcn@latest add ${siteUrl}/r/${name}.json`;
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Tooltip content={done ? "Copied" : "Copy install command"} className={cn("min-w-0 max-w-full", className)}>
      <button
        type="button"
        onClick={async () => {
          try {
            await writeClipboard(command);
          } catch {
            return;
          }
          hit({ type: "item_command", key: name });
          setDone(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setDone(false), 1600);
        }}
        className="group inline-flex h-8 max-w-full min-w-0 items-center gap-2 rounded-lg border bg-card pr-1.5 pl-3 font-mono text-[12.5px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/60 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring pointer-coarse:h-10"
      >
        <span aria-hidden="true" className="text-muted-foreground select-none">
          $
        </span>
        {/* The copied command is whole; under sm the chip elides the host so the item's name stays readable. */}
        <span className="min-w-0 truncate">
          npx shadcn@latest add <span className="text-muted-foreground max-sm:hidden">{`${siteUrl}/r/`}</span>
          <span className="text-muted-foreground sm:hidden">…/r/</span>
          {name}
          <span className="text-muted-foreground">.json</span>
        </span>
        <span className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground group-hover:text-foreground">
          {done ? (
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
              <path d="m3.5 8.5 3 3 6-7" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className="size-3.5">
              <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
              <path d="M10.75 5.25v-1.5a1.5 1.5 0 0 0-1.5-1.5h-5a1.5 1.5 0 0 0-1.5 1.5v5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
            </svg>
          )}
        </span>
        <span aria-live="polite" className="sr-only">
          {done ? "Install command copied" : ""}
        </span>
      </button>
    </Tooltip>
  );
}
