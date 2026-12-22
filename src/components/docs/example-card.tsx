"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { CodeGate, useCodeGate } from "@/components/auth/code-gate";
import { DocsPreview, type DocsPreviewStage, type PreviewTheme } from "@/components/ui/some-uiux/blocks/docs/docs-preview";
import type { PreviewViewport } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { TOKEN_CLASS, tokenize } from "@/components/ui/some-uiux/code-block/code-block-utils";
import { PanelSlotContext } from "./example-kit";
import { HERO_STAGE_LABEL, HeroStage, type HeroStageKind } from "./hero-stage";

export interface ExampleCardProps {
  slug: string;
  n: number;
  title?: string;
  code: string;
  flush?: boolean;
  children: ReactNode;
  /** The preview theme, when something outside the card picks it (the template page's Light / Dark pictures). */
  previewTheme?: PreviewTheme;
  onPreviewThemeChange?: (theme: PreviewTheme) => void;
  /** Minimum preview height in px. */
  minHeight?: number;
  /** The preview width, when something outside the card picks it (the template page's Desktop / Tablet / Phone). */
  viewport?: PreviewViewport;
  /** The toolbar's own theme button and "Open in new tab" link; off where the page shows its own. Default true. */
  ownControls?: boolean;
  /** The surface behind the preview. Default "dots". */
  canvas?: "dots" | "plain";
  /** An in-context view the toolbar can switch to (a background behind a sample hero, an illustration beside one…). */
  stage?: HeroStageKind;
  /** Show the code's first lines under the card, fading out, with a "View code" button that opens the Code tab. */
  peek?: boolean;
}

/** Lines the peek shows. */
const PEEK_LINES = 6;

/** One preview in the docs-preview card (Preview / Code tabs, viewport and theme switch through the /preview frame). */
export function ExampleCard({ slug, n, title, code, flush, children, previewTheme, onPreviewThemeChange, minHeight, viewport, ownControls = true, canvas, stage, peek = false }: ExampleCardProps) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [hasPanel, setHasPanel] = useState(false);
  const ctx = useMemo(() => ({ slot, request: () => setHasPanel(true) }), [slot]);
  const [tab, setTab] = useState<"preview" | "code">("preview");
  // The code needs an account once the gate is on: opening it signed out brings up the sign-in dialog instead, and a
  // reader who signs out on the Code tab is back on Preview.
  const { view, locked } = useCodeGate();
  const shown = locked ? "preview" : tab;
  const box = useRef<HTMLDivElement>(null);
  const stageProp = useMemo<DocsPreviewStage | undefined>(
    () => stage && { value: stage, label: HERO_STAGE_LABEL[stage], render: (preview) => <HeroStage kind={stage}>{preview}</HeroStage> },
    [stage],
  );

  // Copying is gated here as well, so a signed-in copy is counted; the preview and its controls stay free.
  const card = (
    <CodeGate item={slug} kind="example" match='[data-copy="code"]'>
    <DocsPreview
      title={title}
      titleId={title ? `example-${n}` : undefined}
      titleLevel={3}
      code={code}
      lang="tsx"
      flush={flush}
      newTab={ownControls}
      themeSwitch={ownControls}
      canvas={canvas}
      viewport={viewport}
      previewTheme={previewTheme}
      onPreviewThemeChange={onPreviewThemeChange}
      minHeight={minHeight}
      tab={shown}
      onTabChange={(t) => (t === "code" ? void view(() => setTab("code")) : setTab("preview"))}
      stage={stageProp}
      panel={hasPanel ? <div ref={setSlot} /> : undefined}
      frame={({ theme, stage: on }) => `/preview/${slug}/${n}?theme=${theme}${on ? `&stage=${on}` : ""}`}
    >
      {children}
    </DocsPreview>
    </CodeGate>
  );

  return (
    <PanelSlotContext.Provider value={ctx}>
      {peek ? (
        <div ref={box} className="flex min-w-0 flex-col">
          {card}
          {shown === "preview" && (
            <CodePeek
              code={code}
              locked={locked}
              onOpen={() =>
                void view(() => {
                  setTab("code");
                  // Keyboard focus follows to the tab that now shows the code, so the reader is where the code is.
                  requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus());
                })
              }
            />
          )}
        </div>
      ) : (
        card
      )}
    </PanelSlotContext.Provider>
  );
}

/**
 * The first lines of the example's code under its card, fading out, and a "View code" button with the whole length.
 * The lines are a picture of the code (hidden from screen readers); the button is the way in. From sm only: on a
 * phone the install command comes right under the preview instead.
 */
function CodePeek({ code, locked, onOpen }: { code: string; /** Signed out with the gate on: the button says that it asks for an account. */ locked: boolean; onOpen: () => void }) {
  const { lines, total } = useMemo(() => {
    const all = code.trim().split("\n");
    // Skip the directive and blank lines at the top: the peek starts at the first line that says something.
    const start = all.findIndex((l) => l.trim() && !/^["']use client["'];?$/.test(l.trim()));
    return { lines: tokenize(all.slice(Math.max(0, start), Math.max(0, start) + PEEK_LINES).join("\n"), "tsx"), total: all.length };
  }, [code]);
  return (
    <div data-code-peek="" className="relative mt-2 hidden overflow-hidden rounded-xl border bg-card sm:block">
      <pre aria-hidden="true" className="overflow-hidden px-4 pt-3 font-mono text-[12.5px] leading-5 [mask-image:linear-gradient(to_bottom,black_25%,transparent_95%)]">
        {lines.map((line, i) => (
          <div key={i} className="min-h-5 whitespace-pre">
            {line.map((t, k) =>
              t.kind === "plain" || t.kind === "inserted" || t.kind === "deleted" ? (
                <span key={k}>{t.text}</span>
              ) : (
                <span key={k} className={TOKEN_CLASS[t.kind]}>
                  {t.text}
                </span>
              ),
            )}
          </div>
        ))}
      </pre>
      <div className="absolute inset-x-0 bottom-0 flex justify-center pb-3">
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-3.5 text-[13px] font-medium shadow-[0_1px_2px_rgb(0_0_0/0.05),0_6px_16px_-10px_rgb(0_0_0/0.3)] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:h-10"
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 text-muted-foreground">
            <path d="m5.5 4.5-3.5 3.5 3.5 3.5M10.5 4.5l3.5 3.5-3.5 3.5" />
          </svg>
          View code
          <span className="font-normal text-muted-foreground tabular-nums">{locked ? "free account" : `${total} lines`}</span>
        </button>
      </div>
    </div>
  );
}

/** Shown while an example is not ported yet: the card's place, with its name. */
export function PreviewPending({ title, titleId }: { title?: string; titleId?: string }) {
  return (
    <div data-preview-pending="" className="flex min-w-0 flex-col gap-3">
      {title && (
        <h3 id={titleId} className="scroll-mt-24 text-[15px] font-semibold tracking-tight">
          {title}
        </h3>
      )}
      <div className="grid min-h-[220px] place-items-center rounded-2xl border border-dashed bg-muted/20 px-6 py-10 text-center">
        <div>
          <p className="text-[14px] font-medium">Preview pending</p>
          <p className="mt-1 text-[13px] text-muted-foreground">This example has not been ported yet. The props, install command and notes below are complete.</p>
        </div>
      </div>
    </div>
  );
}
