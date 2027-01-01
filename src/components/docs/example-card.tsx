"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useCodeGate } from "@/components/auth/code-gate";
import { Icon } from "@/components/site/icons";
import { explainFailure, retryable, useLazyPart } from "@/components/site/lazy-part";
import { toast } from "@/components/site/toast";
import { writeClipboard } from "@/lib/some-uiux/utils";

const loadView = retryable(() => import("./code-view").then((m) => m.CodeView));

/**
 * The code of an example: a button that opens it in place, and one that copies it. Both ask for the sign-in on the gate's
 * terms. `peek`: its first lines, shown until it is opened.
 */
export function ExampleCode({ slug, title, code, peek }: { slug: string; title: string; code: string; peek?: ReactNode }) {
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
      {!shown && peek}
      <div className="ip-code-acts">
        <button type="button" className="site-btn" aria-expanded={shown} aria-controls={id} aria-label={`${shown ? "Close" : "Read"} the code of ${title}`} onClick={() => (shown ? setOpen(false) : void view(() => setOpen(true)))}>
          {shown ? "Close the code" : locked ? "Sign in to read the code" : "Read the code"}
          {!shown && <span className="ip-quiet">{lines} lines</span>}
        </button>
        <button type="button" className="site-ib" aria-label={`Copy the code of ${title}`} title="Copy the code" onClick={copy}>
          <Icon name="copy" />
        </button>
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

export interface ExampleCardProps {
  slug: string;
  n: number;
  title: string;
  /** The heading's id: "example-2". */
  id: string;
  /** Its height in a 720px frame and on a phone. */
  box: [number, number];
  /** Left out for a second view of an example whose code is elsewhere on the page. */
  code?: string;
  /** "site": a whole page in a window, which takes the pointer once it is asked to. */
  kind?: "thing" | "site";
  /** The example in a place of its own: behind or beside a sample hero, or in a sample page (/preview …&stage=). */
  stage?: string;
}

/**
 * An example on its ground: the demo with its own controls, and its code. It runs in a frame, as on the stage, which the
 * browser loads when it comes near: a demo cannot take the page's focus, lay its dialog over the site or mix its styles
 * with it, and "phone width" is a real one. The room comes from the stored height (content/example-boxes.json); a demo
 * that grows gets more.
 */
export function ExampleCard({ slug, n, title, id, box, code, kind = "thing", stage }: ExampleCardProps) {
  const site = kind === "site";
  const frame = useRef<HTMLIFrameElement>(null);
  const [phone, setPhone] = useState(false);
  /** A theme other than the page's: the demo then brings its own background. */
  const [look, setLook] = useState<"light" | "dark" | null>(null);
  const [run, setRun] = useState(0);
  const [grown, setGrown] = useState(0);
  const [woken, setWoken] = useState(false);

  useEffect(() => {
    if (site) return;
    const on = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow || e.data?.type !== "su-frame-height" || typeof e.data.height !== "number") return;
      const h = Math.ceil(e.data.height);
      setGrown((old) => Math.max(old, h));
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [site]);
  const restart = () => {
    setGrown(0);
    setWoken(false);
    setRun((r) => r + 1);
  };

  // Without ?theme= the frame takes the visitor's theme before its first paint, and follows it.
  const query = [stage ? `stage=${stage}` : site ? "" : "controls=1", look ? `theme=${look}` : stage || site ? "" : "ground=clear"].filter(Boolean).join("&");
  return (
    <figure className="ip-ex" data-own={look || stage || site ? "" : undefined}>
      <figcaption>
        <h3 id={id}>{title}</h3>
        <button type="button" className="site-ib max-[719px]:hidden!" aria-pressed={phone} aria-label={`${title} at phone width`} title="Phone width" onClick={() => (setPhone(!phone), restart())}>
          <Icon name="phone" />
        </button>
        <button
          type="button"
          className="site-ib"
          aria-pressed={look !== null}
          aria-label={`${title} in the other theme`}
          title="The other theme"
          onClick={() => {
            setLook(look ? null : document.documentElement.classList.contains("dark") ? "light" : "dark");
            restart();
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="site-ic">
            <circle cx="12" cy="12" r="8" />
            <path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" />
          </svg>
        </button>
        <button type="button" className="site-ib" aria-label={`Start ${title} again`} title="Start again" onClick={restart}>
          <Icon name="again" />
        </button>
        <a href={`/preview/${slug}/${n}${stage ? `?stage=${stage}` : ""}`} target="_blank" rel="noopener" className="site-ib" aria-label={`Open ${title} in a new tab`} title="Open in a new tab">
          <Icon name="out" />
        </a>
      </figcaption>
      <div className="ip-scene">
        <div className={site ? "ip-window" : "ip-box"} data-phone={phone ? "" : undefined} data-wide={stage ? "" : undefined} style={{ "--ip-h": box[0], "--ip-hp": box[1], "--ip-grown": grown } as CSSProperties}>
          <iframe key={`${phone}-${look}-${run}`} ref={frame} src={`/preview/${slug}/${n}${query && `?${query}`}`} title={`${title}, running`} loading="lazy" tabIndex={site && !woken ? -1 : undefined} />
          {site && !woken && (
            <button
              type="button"
              className="site-wake"
              aria-label={`Use ${title} here`}
              onClick={() => {
                setWoken(true);
                frame.current?.focus();
              }}
            >
              <span>
                <Icon name="pointer" />
                Use it here
              </span>
            </button>
          )}
        </div>
      </div>
      {code && <ExampleCode slug={slug} title={title} code={code} />}
    </figure>
  );
}
