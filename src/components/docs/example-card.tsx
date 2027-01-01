"use client";

import { useId, useState } from "react";
import { useCodeGate } from "@/components/auth/code-gate";
import { Icon } from "@/components/site/icons";
import { explainFailure, retryable, useLazyPart } from "@/components/site/lazy-part";
import { toast } from "@/components/site/toast";
import type { ExampleBox } from "@/lib/example-boxes";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { Demo, DemoTools, useDemoView } from "./demo";
import { FoldButton, useFold } from "./fold";

const loadView = retryable(() => import("./code-view").then((m) => m.CodeView));

/**
 * The code of an example: a button that opens it in place, and one that copies it. Both ask for the sign-in on the gate's
 * terms.
 */
export function ExampleCode({ slug, title, code }: { slug: string; title: string; code: string }) {
  const [open, setOpen] = useState(false);
  const { run, view, locked } = useCodeGate({ item: slug, kind: "example" });
  const id = useId();
  // Signing out closes it.
  const shown = open && !locked;
  const Code = useLazyPart(loadView, shown);
  const why = Code.failed && explainFailure(Code.failed, "The code", Code.retry);
  const lines = code.trimEnd().split("\n").length;
  const copy = () =>
    void run(async () => {
      await writeClipboard(code);
      toast(`The code of ${title} copied`);
    }).catch(() => toast("Could not copy: the browser blocked the clipboard"));
  return (
    <div className="ip-code" data-open={shown ? "" : undefined}>
      <div className="ip-code-acts">
        <button type="button" className="site-btn" aria-expanded={shown} aria-controls={id} onClick={() => (shown ? setOpen(false) : void view(() => setOpen(true)))}>
          {shown ? "Close the code" : locked ? "Sign in to read the code" : "Read the code"}
          <span className="sr-only"> of {title}</span>
          {!shown && <span className="ip-quiet">{lines} lines</span>}
        </button>
        {/* Signed out the other button already says what it takes. */}
        {!locked && (
          <button type="button" className="site-btn" data-small="" aria-label={`Copy the code of ${title}`} onClick={copy}>
            <Icon name="copy" />
            Copy
          </button>
        )}
      </div>
      <div id={id} className="contents">
        {shown && code.includes('"@/components/docs/') && (
          <p className="ip-code-note">
            The frame and controls around this demo come from <code>@/components/docs</code>, which is part of this site and not of the item. Leave that import out and use your own.
          </p>
        )}
        {shown && Code.View && <Code.View code={code} label={`The code of ${title}`} />}
        {shown && why && (
          <p role="alert">
            {why.text}{" "}
            <button type="button" className="site-link" onClick={why.act}>
              {why.label}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * An example below the first: its name, its tools, the demo and its code. On a phone it is a closed row until it is asked
 * for, so that what comes after stays near; a link to it opens it.
 */
export function ExampleCard({ slug, n, title, id, box, code, stage }: {
  slug: string;
  n: number;
  title: string;
  /** The heading's id: "example-2". */
  id: string;
  /** Left out for a whole page (a template). */
  box?: ExampleBox;
  /** Left out for a second view of an example whose code is elsewhere on the page. */
  code?: string;
  stage?: string;
}) {
  const demo = useDemoView();
  const fold = useFold(id);
  return (
    <figure className="ip-ex ip-fold" data-open={fold.open ? "" : undefined}>
      <figcaption>
        <h3 id={id}>{title}</h3>
        <FoldButton fold={fold} title={title} />
        <DemoTools title={title} href={`/preview/${slug}/${n}${stage ? `?stage=${stage}` : ""}`} site={!box} demo={demo} />
      </figcaption>
      <Demo slug={slug} n={n} title={title} box={box} stage={stage} view={demo.view} onAwake={() => demo.change({ awake: true })} />
      {code && <ExampleCode slug={slug} title={title} code={code} />}
    </figure>
  );
}
