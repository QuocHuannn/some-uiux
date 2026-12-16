"use client";

/**
 * LinkUnfurl: a message composer that turns the addresses you paste or type into previews. A finished address
 * (pasted, or followed by a space) gets a chip under the field with a light sweep while its preview loads; when it
 * arrives the chip grows into a Link Preview card in one morph (transform from the chip's box, opacity for the
 * contents). Collapse folds the card back into its chip, Remove preview drops the card and keeps the address in the
 * text, and deleting the address from the text drops its preview and cancels its request.
 */

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent, type KeyboardEvent, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION } from "@/lib/some-uiux/motion-utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Button } from "@/components/ui/some-uiux/button";
import { LinkPreview, hostOf } from "@/components/ui/some-uiux/link-preview/link-preview";

export interface LinkUnfurlPreview {
  url: string;
  title: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  siteName?: string;
  favicon?: string;
}

export interface LinkUnfurlMessage {
  text: string;
  /** Previews that were showing (open or folded) when the message was sent. */
  previews: LinkUnfurlPreview[];
}

export interface LinkUnfurlHandle {
  /** Inserts text at the caret as a paste does: every address in it unfurls. For demos and your own paste buttons. */
  paste: (text: string) => void;
  focus: () => void;
}

export interface LinkUnfurlProps {
  /** Name of the message field for screen readers. Default "Message". */
  label?: string;
  /** Default "Write a message". */
  placeholder?: string;
  defaultValue?: string;
  /** Gets a preview for an address, typically by calling your server. Resolve to null when a page offers nothing to show. Listen to `abort`: it fires once the address is deleted, the preview dismissed or the message sent. Default: a preview made from the address after a short wait. */
  resolve?: (address: string, abort: AbortSignal) => Promise<LinkUnfurlPreview | null>;
  /** Turn a chip into its card the moment the preview comes back. Default true; false leaves a chip to press. */
  autoExpand?: boolean;
  /** At most this many previews; further addresses stay plain text. Default 3. */
  maxPreviews?: number;
  /** Enter or Send. A returned promise keeps the composer busy until it settles; a rejection's message shows under it. */
  onSend?: (message: LinkUnfurlMessage) => void | Promise<unknown>;
  /** Default "Send". */
  sendLabel?: string;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<LinkUnfurlHandle>;
}

type Entry = { url: string; status: "loading" | "ready" | "none"; preview?: LinkUnfurlPreview; open: boolean; dismissed: boolean };

const URL_RE = /https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]}]/g;

/** Addresses in `text` that are finished: followed by whitespace, or every one of them after a paste. */
function finishedUrls(text: string, all: boolean): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(URL_RE)) {
    const end = (m.index ?? 0) + m[0].length;
    if (all || /\s/.test(text[end] ?? "")) if (!out.includes(m[0])) out.push(m[0]);
  }
  return out;
}

/** The fallback: a preview from the address alone (host as site, last path part as title). */
function plainPreview(url: string, abort: AbortSignal): Promise<LinkUnfurlPreview | null> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      let title = hostOf(url);
      try {
        const last = new URL(url).pathname.split("/").filter(Boolean).pop();
        if (last) title = decodeURIComponent(last).replace(/[-_]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
      } catch {
        /* keep the host */
      }
      resolve({ url, title });
    }, 900);
    abort.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

function Globe() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.3">
      <circle cx="8" cy="8" r="6.25" />
      <path d="M1.75 8h12.5M8 1.75c1.8 1.7 2.7 3.8 2.7 6.25S9.8 12.55 8 14.25M8 1.75C6.2 3.45 5.3 5.55 5.3 8s.9 4.55 2.7 6.25" />
    </svg>
  );
}

export function LinkUnfurl({
  label = "Message",
  placeholder = "Write a message",
  defaultValue = "",
  resolve = plainPreview,
  autoExpand = true,
  maxPreviews = 3,
  onSend,
  sendLabel = "Send",
  className,
  style,
  ref,
}: LinkUnfurlProps) {
  const uid = useId();
  const reduced = useReducedMotion();
  const area = useRef<HTMLTextAreaElement>(null);
  const lane = useRef<HTMLUListElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [text, setText] = useState(defaultValue);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [announce, setAnnounce] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const pasteAll = useRef(false);
  const requests = useRef(new Map<string, AbortController>());
  const resolveRef = useRef(resolve);
  const autoRef = useRef(autoExpand);
  useLayoutEffect(() => {
    resolveRef.current = resolve;
    autoRef.current = autoExpand;
  });
  // A chip's box, kept just before it turns into a card (or the card's, before it folds), for the morph.
  const morphFrom = useRef(new Map<string, DOMRect>());
  // Where focus goes after the render that swaps a chip and a card.
  const focusNext = useRef<string | null>(null);
  const focusedChip = useRef<string | null>(null);

  const load = useCallback((url: string) => {
    requests.current.get(url)?.abort();
    const ctrl = new AbortController();
    requests.current.set(url, ctrl);
    setAnnounce(`Loading a preview for ${hostOf(url) || url}.`);
    resolveRef.current(url, ctrl.signal).then(
      (preview) => {
        if (ctrl.signal.aborted) return;
        requests.current.delete(url);
        // A focused chip (a retry) is about to become a card: its fold button takes the focus.
        const active = document.activeElement;
        if (preview && autoRef.current && active instanceof HTMLElement && active.dataset.chip === url) focusedChip.current = url;
        setEntries((list) => list.map((e) => (e.url !== url ? e : preview ? { ...e, status: "ready", preview: { ...preview, url }, open: autoRef.current } : { ...e, status: "none", open: false })));
        setAnnounce(preview ? `Preview ready: ${preview.title}.` : `No preview for ${hostOf(url) || url}.`);
      },
      () => {
        if (ctrl.signal.aborted) return;
        requests.current.delete(url);
        setEntries((list) => list.map((e) => (e.url === url ? { ...e, status: "none", open: false } : e)));
        setAnnounce(`No preview for ${hostOf(url) || url}.`);
      },
    );
  }, []);

  const entriesRef = useRef(entries);
  useLayoutEffect(() => {
    entriesRef.current = entries;
  });
  // Keep the previews in step with the finished addresses in the text.
  const sync = (value: string, all: boolean) => {
    const list = entriesRef.current;
    // Every address still in the text keeps its preview, finished or not (editing after it must not drop it).
    const present = new Set(value.match(URL_RE) ?? []);
    const kept = list.filter((e) => present.has(e.url));
    const added = finishedUrls(value, all)
      .filter((u) => !kept.some((e) => e.url === u))
      .slice(0, Math.max(0, maxPreviews - kept.filter((e) => !e.dismissed).length));
    if (!added.length && kept.length === list.length) return;
    for (const e of list) if (!present.has(e.url)) requests.current.get(e.url)?.abort();
    const next = [...kept, ...added.map((url): Entry => ({ url, status: "loading", open: false, dismissed: false }))];
    entriesRef.current = next;
    setEntries(next);
    for (const u of added) load(u);
  };
  const retry = (url: string) => {
    setEntries((l) => l.map((x) => (x.url === url ? { ...x, status: "loading" } : x)));
    load(url);
  };

  useEffect(() => {
    const reqs = requests.current;
    return () => reqs.forEach((c) => c.abort());
  }, []);
  // A starting value with addresses unfurls once, after mount.
  useEffect(() => {
    if (defaultValue) sync(defaultValue, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const v = e.target.value;
    const all = pasteAll.current || (e.nativeEvent as InputEvent).inputType === "insertFromPaste";
    pasteAll.current = false;
    setText(v);
    setSent(false);
    setError(null);
    sync(v, all);
  };

  /** Inserts text at the caret as a paste would (for demos and your own paste buttons). */
  const insert = (snippet: string) => {
    const el = area.current;
    const at = el ? el.selectionStart : text.length;
    const to = el ? el.selectionEnd : text.length;
    const before = text.slice(0, at);
    const pad = before && !/\s$/.test(before) ? " " : "";
    const v = `${before}${pad}${snippet}${text.slice(to)}`;
    setText(v);
    sync(v, true);
    requestAnimationFrame(() => {
      const caret = before.length + pad.length + snippet.length;
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  };
  useImperativeHandle(ref, () => ({ paste: insert, focus: () => area.current?.focus() }));

  const setOpen = (url: string, open: boolean, from: HTMLElement | null) => {
    if (from) morphFrom.current.set(url, from.getBoundingClientRect());
    focusNext.current = open ? `collapse:${url}` : `chip:${url}`;
    setEntries((list) => list.map((e) => (e.url === url ? { ...e, open } : e)));
    const p = entries.find((e) => e.url === url)?.preview;
    setAnnounce(open ? `Preview open: ${p?.title ?? url}.` : "Preview folded.");
  };
  const fold = (url: string) => {
    const card = lane.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(url)}"]`);
    const chipBox = morphFrom.current.get(`chip:${url}`);
    if (!card || reduced || !chipBox || typeof card.animate !== "function") return setOpen(url, false, null);
    const b = card.getBoundingClientRect();
    const a = card.animate(
      [{ transform: "none", opacity: 1 }, { transform: `translate(${chipBox.left - b.left}px, ${chipBox.top - b.top}px) scale(${chipBox.width / b.width}, ${chipBox.height / b.height})`, opacity: 0.4 }],
      { duration: MOTION.base, easing: EASE.out, fill: "forwards" },
    );
    const done = () => setOpen(url, false, null);
    a.finished.then(done, done);
  };
  const removePreview = (url: string) => {
    requests.current.get(url)?.abort();
    setEntries((list) => list.map((e) => (e.url === url ? { ...e, dismissed: true, open: false } : e)));
    setAnnounce("Preview removed. The link stays in the message.");
    // Its controls go away: focus returns to the message.
    requestAnimationFrame(() => area.current?.focus());
  };

  // After a swap: morph the new card out of its chip, and put focus where the person expects it.
  useLayoutEffect(() => {
    const key = focusNext.current;
    if (!key) return;
    focusNext.current = null;
    const [kind, url] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
    const root = lane.current;
    if (!root) return;
    if (kind === "collapse") {
      const card = root.querySelector<HTMLElement>(`[data-card="${CSS.escape(url)}"]`);
      const from = morphFrom.current.get(url);
      if (card && from && typeof card.animate === "function") {
        morphFrom.current.set(`chip:${url}`, from);
        const b = card.getBoundingClientRect();
        if (reduced) card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
        else card.animate([{ transform: `translate(${from.left - b.left}px, ${from.top - b.top}px) scale(${from.width / b.width}, ${from.height / b.height})`, opacity: 0.5 }, { transform: "none", opacity: 1 }], { duration: MOTION.glide, easing: EASE.glide });
      }
      root.querySelector<HTMLElement>(`[data-collapse="${CSS.escape(url)}"]`)?.focus({ preventScroll: true });
    } else root.querySelector<HTMLElement>(`[data-chip="${CSS.escape(url)}"]`)?.focus({ preventScroll: true });
  });

  // Cards that open on their own (autoExpand) also grow out of their chip; a focused chip hands focus to the card.
  const chipBoxes = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const root = lane.current;
    if (!root) return;
    for (const e of entries) {
      const chip = root.querySelector<HTMLElement>(`[data-chip="${CSS.escape(e.url)}"]`);
      if (chip) chipBoxes.current.set(e.url, chip.getBoundingClientRect());
      const card = root.querySelector<HTMLElement>(`[data-card="${CSS.escape(e.url)}"]:not([data-morphed])`);
      if (!card) continue;
      card.dataset.morphed = "";
      if (focusedChip.current === e.url) {
        focusedChip.current = null;
        card.querySelector<HTMLElement>("[data-collapse]")?.focus({ preventScroll: true });
      }
      const from = chipBoxes.current.get(e.url);
      if (from) morphFrom.current.set(`chip:${e.url}`, from);
      if (!from || focusNext.current || typeof card.animate !== "function") continue;
      const b = card.getBoundingClientRect();
      if (reduced) card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
      else card.animate([{ transform: `translate(${from.left - b.left}px, ${from.top - b.top}px) scale(${from.width / b.width}, ${from.height / b.height})`, opacity: 0.5 }, { transform: "none", opacity: 1 }], { duration: MOTION.glide, easing: EASE.glide });
    }
  }, [entries, reduced]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if (sending || !text.trim()) return;
    const message: LinkUnfurlMessage = { text: text.trim(), previews: entries.filter((x) => x.status === "ready" && !x.dismissed && x.preview).map((x) => x.preview!) };
    setSending(true);
    setError(null);
    try {
      await onSend?.(message);
      requests.current.forEach((c) => c.abort());
      requests.current.clear();
      setText("");
      setEntries([]);
      setSent(true);
      setAnnounce("Message sent.");
      // Send turns disabled once the field is empty: if it had focus, the field takes it for the next message.
      const active = document.activeElement;
      if (!active || active === document.body || form.current?.contains(active)) area.current?.focus({ preventScroll: true });
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "The message did not send. Try again.");
    } finally {
      setSending(false);
    }
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send();
    }
  };

  const visible = entries.filter((e) => !e.dismissed);
  const hintId = `${uid}-hint`;

  return (
    <div
      data-slot="link-unfurl"
      className={cn("w-full max-w-[34rem]", className)}
      style={style}
    >
      <form ref={form} onSubmit={send} className="rounded-[22px] border bg-card p-2 shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-shadow focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_60%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_14%,transparent)]">
        <label htmlFor={`${uid}-field`} className="sr-only">
          {label}
        </label>
        <textarea
          ref={area}
          id={`${uid}-field`}
          value={text}
          rows={2}
          placeholder={placeholder}
          aria-describedby={hintId}
          readOnly={sending}
          onChange={onChange}
          onKeyDown={onKeyDown}
          onPaste={() => (pasteAll.current = true)}
          className="field-sizing-content block max-h-48 min-h-[3.25rem] w-full resize-none bg-transparent px-2.5 py-2 text-[14.5px] leading-relaxed outline-none placeholder:text-muted-foreground"
        />
        <span id={hintId} className="sr-only">
          Enter sends the message and Shift+Enter starts a new line. Pasted links get a preview under the message.
        </span>
        <div className="flex items-center justify-between gap-3 px-1.5 pt-1">
          <span className="truncate text-[12px] text-muted-foreground">{sent ? "Sent" : visible.length ? `${visible.length} ${visible.length === 1 ? "preview" : "previews"}` : "Links get a preview"}</span>
          <Button type="submit" size="sm" loading={sending} disabled={!text.trim() && !sending}>
            {sendLabel}
          </Button>
        </div>
      </form>
      {error && (
        <p role="alert" className="mt-2 px-2 text-[13px] text-destructive">
          {error}
        </p>
      )}
      <ul ref={lane} aria-label="Link previews" className={cn("flex flex-col items-start gap-2", visible.length ? "mt-3" : "")}>
        {visible.map((e) => {
          const p = e.preview;
          const host = hostOf(e.url) || e.url;
          if (e.open && p)
            return (
              <li key={e.url} data-card={e.url} className="relative w-full max-w-sm origin-top-left">
                <LinkPreview href={p.url} title={p.title} description={p.description} image={p.image} imageAlt={p.imageAlt} siteName={p.siteName} favicon={p.favicon} />
                <span className="absolute top-2 right-2 flex gap-1">
                  <button
                    type="button"
                    data-collapse={e.url}
                    aria-label={`Fold the preview of ${p.title}`}
                    onClick={() => fold(e.url)}
                    className={cn("grid size-7 place-items-center rounded-full border bg-background/90 text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-background pointer-coarse:size-9", focusRing)}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 10l4-4 4 4" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove the preview of ${p.title}`}
                    onClick={() => removePreview(e.url)}
                    className={cn("grid size-7 place-items-center rounded-full border bg-background/90 text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-background pointer-coarse:size-9", focusRing)}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                    </svg>
                  </button>
                </span>
              </li>
            );
          const loading = e.status === "loading";
          return (
            <li key={e.url} className="flex max-w-full items-center gap-1">
              <button
                type="button"
                data-chip={e.url}
                aria-disabled={loading || undefined}
                aria-busy={loading || undefined}
                aria-label={loading ? `Loading a preview for ${host}` : p ? `Show the preview of ${p.title}` : `No preview for ${host}. Try again`}
                onClick={(ev) => {
                  if (loading) return;
                  if (p) setOpen(e.url, true, ev.currentTarget);
                  else retry(e.url);
                }}
                className={cn(
                  "relative inline-flex h-8 max-w-[18rem] items-center gap-2 overflow-hidden rounded-full border bg-card px-3 text-[13px] transition-colors hover:bg-muted aria-disabled:cursor-progress",
                  focusRing,
                )}
              >
                {p?.favicon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.favicon} alt="" className="size-4 shrink-0 rounded-[4px] object-cover" />
                ) : (
                  <Globe />
                )}
                <span className={cn("truncate", loading || !p ? "text-muted-foreground" : "font-medium")}>{p ? p.title : host}</span>
                {e.status === "none" && <span className="shrink-0 text-[12px] text-muted-foreground">· retry</span>}
                {loading && (
                  <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
                    <span className="absolute inset-y-0 left-0 w-1/2 bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--foreground)_10%,transparent),transparent)] [animation:su-link-unfurl-sweep_1.1s_var(--su-ease-inout,ease-in-out)_infinite] motion-reduce:hidden" />
                  </span>
                )}
              </button>
              {p && (
                <button
                  type="button"
                  aria-label={`Remove the preview of ${p.title}`}
                  onClick={() => removePreview(e.url)}
                  className={cn("grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", focusRing)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                  </svg>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </div>
  );
}

export default LinkUnfurl;
