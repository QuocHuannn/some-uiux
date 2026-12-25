"use client";
/** @registry name="share-chat" type="ui" title="Share Chat" description="Share a conversation as a read-only snapshot: a public-link switch, a preview of what the link shows, copy, QR code and the system share sheet, an Update link when newer messages are left out, and a list of your shared links to copy or revoke." */
/*
 * Adapted from danny-avila/LibreChat (MIT, © 2026 LibreChat) client/src/components/Conversations/ConvoOptions/ShareButton.tsx and
 * SharedLinkButton.tsx @0587a81 (snapshot up to the latest message, update to include newer ones, revoke, QR, native share),
 * and miurla/morphic (Apache-2.0, © miurla/morphic contributors) components/chat-share.tsx @3962dfc (dialog copy-link flow). Modified by some-uiux.
 */

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Switch } from "@/components/ui/some-uiux/switch";
import { QRCode } from "@/components/ui/some-uiux/qr-code/qr-code";

export interface SharedLink {
  id: string;
  url: string;
  /** Title of the chat it shares. */
  title: string;
  /** ISO date the snapshot was taken. */
  createdAt: string;
  /** Messages in the snapshot. */
  messageCount: number;
  /** Whether the snapshot shows your name. */
  showName?: boolean;
}

export interface ShareMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

export interface ShareOptions {
  showName: boolean;
}

export interface ShareChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The chat's title. */
  title: string;
  /** The chat as it is now; the preview shows the last few. */
  messages: ShareMessage[];
  /** The current link of this chat, or null when it is not shared. */
  link: SharedLink | null;
  /** Make the link (snapshot of every message so far). Reject to show an error. */
  onCreate: (options: ShareOptions) => Promise<void>;
  /** Retake the snapshot so it includes newer messages and the current options. */
  onUpdate: (options: ShareOptions) => Promise<void>;
  /** Turn the link off: whoever has it loses access. */
  onRevoke: () => Promise<void>;
  /** Your name as it would show on the snapshot. */
  author?: string;
  /** Messages shown in the preview. Default 3. */
  previewCount?: number;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I = {
  copy: (
    <svg {...svg}>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.5" />
    </svg>
  ),
  check: (
    <svg {...svg}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  ),
  qr: (
    <svg {...svg}>
      <rect x="2" y="2" width="4.5" height="4.5" rx="1" />
      <rect x="9.5" y="2" width="4.5" height="4.5" rx="1" />
      <rect x="2" y="9.5" width="4.5" height="4.5" rx="1" />
      <path d="M9.5 9.5h2v2M14 9.5v.01M9.5 14h.01M12 12h2v2" />
    </svg>
  ),
  share: (
    <svg {...svg}>
      <path d="M8 10V2M5 4.5L8 1.75 11 4.5M4.5 7H3.5A1.5 1.5 0 0 0 2 8.5v4A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5v-4A1.5 1.5 0 0 0 12.5 7h-1" />
    </svg>
  ),
  refresh: (
    <svg {...svg}>
      <path d="M12.75 6A5 5 0 1 0 13 9.5M13 3v3h-3" />
    </svg>
  ),
  link: (
    <svg {...svg}>
      <path d="M6.75 9.25a3 3 0 0 0 4.24 0l2-2a3 3 0 0 0-4.24-4.24l-.75.75M9.25 6.75a3 3 0 0 0-4.24 0l-2 2a3 3 0 0 0 4.24 4.24l.75-.75" />
    </svg>
  ),
  alert: (
    <svg {...svg}>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 5v3.5M8 10.75v.01" />
    </svg>
  ),
};

/** "Dec 9, 2026" in UTC, so server and browser print the same text. */
export function formatShareDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d);
}

// navigator.share exists only in some browsers; the server says no, so its render matches the first one here.
const never = () => () => {};
const hasShareSheet = () => typeof navigator.share === "function";

const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : "Something went wrong. Try again.");

/** Copy text, then show a check for a moment. One stable live region announces it. */
function useCopied(): [string | null, (key: string, text: string) => Promise<void>] {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [
    copied,
    async (key, text) => {
      await writeClipboard(text);
      setCopied(key);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), 1600);
    },
  ];
}

function ErrorLine({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-lg bg-red-500/[0.06] px-3 py-2 text-[12.5px] text-red-700 dark:bg-red-500/10 dark:text-red-300">
      <span className="mt-px flex-none [&>svg]:size-3.5">{I.alert}</span>
      {children}
    </p>
  );
}

/**
 * The share dialog of a chat. The switch makes or revokes a public link to a read-only snapshot; once there is one,
 * the link copies, shows as a QR code or goes to the system share sheet, and an Update link appears when the chat
 * has newer messages than the snapshot (or the name option changed). Async actions show a spinner and errors inline.
 */
export function ShareChatDialog({ open, onOpenChange, title, messages, link, onCreate, onUpdate, onRevoke, author = "You", previewCount = 3 }: ShareChatDialogProps) {
  const [showName, setShowName] = useState(link?.showName ?? true);
  const [busy, setBusy] = useState<"create" | "update" | "revoke" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  // The confirm row replaces itself; focus goes back to the Public link switch once it is enabled again.
  const switchBox = useRef<HTMLSpanElement>(null);
  const refocusSwitch = useRef(false);
  useEffect(() => {
    const sw = switchBox.current?.querySelector<HTMLElement>("[role=switch]");
    if (!refocusSwitch.current || !sw || sw.matches(":disabled")) return;
    refocusSwitch.current = false;
    sw.focus({ preventScroll: true });
  });
  const closeConfirm = () => {
    refocusSwitch.current = true;
    setConfirmRevoke(false);
  };
  const [qr, setQr] = useState(false);
  const canShare = useSyncExternalStore(never, hasShareSheet, () => false);
  const [copied, copy] = useCopied();
  const urlId = useId();
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setError(null);
      setConfirmRevoke(false);
      setQr(false);
      setShowName(link?.showName ?? true);
    }
  }

  const newer = link ? Math.max(0, messages.length - link.messageCount) : 0;
  const optionsChanged = !!link && (link.showName ?? true) !== showName;
  const snapshot = link ? messages.slice(0, link.messageCount) : messages;
  const preview = snapshot.slice(-previewCount);

  const run = async (kind: "create" | "update" | "revoke", fn: () => Promise<void>) => {
    setBusy(kind);
    setError(null);
    try {
      await fn();
      if (kind === "revoke") {
        closeConfirm();
        setQr(false);
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const nativeShare = async () => {
    if (!link) return;
    try {
      await navigator.share({ title, url: link.url });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("The share sheet could not open. Copy the link instead.");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      sheet
      title="Share chat"
      description="Anyone with the link can read a snapshot of this chat. They can't see what you write after it, or reply in it."
    >
      <div className="flex flex-col gap-4 pb-3">
        <figure className="overflow-hidden rounded-xl border border-border bg-background">
          <figcaption className="flex items-center gap-2 border-b border-border px-3 py-2 text-[12px] text-muted-foreground">
            <span className="min-w-0 flex-1 truncate font-medium text-foreground">{title}</span>
            <span className="flex-none tabular-nums">{`${snapshot.length} ${snapshot.length === 1 ? "message" : "messages"}`}</span>
          </figcaption>
          <div className="flex max-h-56 flex-col gap-2 overflow-y-auto px-3 py-3" tabIndex={0} aria-label="Snapshot preview">
            {preview.length === 0 && <p className="text-[12.5px] text-muted-foreground">This chat has no messages yet.</p>}
            {snapshot.length > preview.length && <p className="text-center text-[11.5px] text-muted-foreground">{`${snapshot.length - preview.length} earlier`}</p>}
            {preview.map((m) => (
              <div key={m.id} className={cn("text-[12.5px] leading-relaxed", m.role === "user" ? "ml-auto max-w-[85%] rounded-xl bg-muted px-3 py-1.5" : "text-foreground/80")}>
                {m.role === "user" && showName && <span className="mb-0.5 block text-[11px] font-medium text-muted-foreground">{author}</span>}
                <span className="line-clamp-2">{m.text}</span>
              </div>
            ))}
          </div>
        </figure>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block font-medium">Public link</span>
              <span className="block text-[12.5px] text-muted-foreground">{link ? `Snapshot from ${formatShareDate(link.createdAt)}` : "Off. Nobody else can see this chat."}</span>
            </span>
            <span ref={switchBox} className="contents">
            <Switch
              aria-label="Public link"
              checked={!!link || busy === "create"}
              disabled={busy !== null || messages.length === 0}
              onCheckedChange={(on) => (on ? run("create", () => onCreate({ showName })) : setConfirmRevoke(true))}
            />
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block font-medium">Show my name</span>
              <span className="block text-[12.5px] text-muted-foreground">{showName ? `Your messages show as ${author}` : "Your messages show without a name"}</span>
            </span>
            <Switch aria-label="Show my name" checked={showName} disabled={busy !== null} onCheckedChange={setShowName} />
          </div>
        </div>

        {busy === "create" && (
          <p role="status" className="text-[12.5px] text-muted-foreground">
            Making the link…
          </p>
        )}

        {link && !confirmRevoke && (
          <div className="flex flex-col gap-2.5 animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]">
            <label htmlFor={urlId} className="sr-only">
              Share link
            </label>
            <div className="flex min-w-0 items-center gap-1.5 rounded-[10px] border border-border bg-background p-1 pl-2.5">
              <span className="flex-none text-muted-foreground [&>svg]:size-3.5">{I.link}</span>
              <input id={urlId} readOnly value={link.url} onFocus={(e) => e.currentTarget.select()} className="h-7 min-w-0 flex-1 bg-transparent font-mono text-[12px] text-foreground outline-none focus-visible:underline" />
              <Button size="sm" variant="primary" icon={copied === "link" ? I.check : I.copy} onClick={() => copy("link", link.url)}>
                {copied === "link" ? "Copied" : "Copy"}
              </Button>
            </div>
            <div className="-ml-1 flex flex-wrap items-center gap-1">
              <Button size="xs" variant="ghost" icon={I.qr} aria-expanded={qr} onClick={() => setQr(!qr)}>
                {qr ? "Hide QR code" : "QR code"}
              </Button>
              {canShare && (
                <Button size="xs" variant="ghost" icon={I.share} onClick={nativeShare}>
                  Share…
                </Button>
              )}
            </div>
            {qr && (
              <div className="flex justify-center animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]">
                <QRCode value={link.url} size={136} label={`QR code for the link to ${title}`} />
              </div>
            )}
            {(newer > 0 || optionsChanged) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg bg-muted/60 px-3 py-2 text-[12.5px]">
                <span className="min-w-0 flex-[1_1_12rem] text-muted-foreground">
                  {newer > 0 ? `${newer} newer ${newer === 1 ? "message isn't" : "messages aren't"} in the link.` : "The name setting changed since the snapshot."}
                </span>
                <Button size="xs" variant="secondary" icon={I.refresh} loading={busy === "update"} onClick={() => run("update", () => onUpdate({ showName }))}>
                  Update link
                </Button>
              </div>
            )}
          </div>
        )}

        {link && confirmRevoke && (
          <div role="group" aria-label="Revoke the link" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-red-500/25 bg-red-500/[0.05] px-3 py-2.5 text-[12.5px] animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]">
            <span className="min-w-0 flex-[1_1_14rem]">Turn off the link? Anyone who has it loses access. A new link will have a different address.</span>
            <span className="flex flex-none gap-1.5">
              <Button size="xs" variant="ghost" disabled={busy === "revoke"} onClick={closeConfirm} autoFocus>
                Keep it
              </Button>
              <Button size="xs" variant="destructive" loading={busy === "revoke"} onClick={() => run("revoke", onRevoke)}>
                Turn off
              </Button>
            </span>
          </div>
        )}

        {error && <ErrorLine>{error}</ErrorLine>}
        <span role="status" className="sr-only">
          {copied === "link" ? "Link copied" : ""}
        </span>
      </div>
    </Dialog>
  );
}

export interface SharedLinksProps {
  links: SharedLink[];
  /** Revoke one link. Reject to keep the row and show an error. */
  onRevoke: (link: SharedLink) => Promise<void>;
  /** Open the chat the link was made from. */
  onOpenChat?: (link: SharedLink) => void;
  className?: string;
}

/** Your shared links, newest first, each with Copy and Revoke (confirmed in the row). Settings › Data, usually. */
export function SharedLinks({ links, onRevoke, onOpenChat, className }: SharedLinksProps) {
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; text: string } | null>(null);
  const [copied, copy] = useCopied();
  const listRef = useRef<HTMLUListElement>(null);

  const revoke = async (link: SharedLink, index: number) => {
    setBusy(link.id);
    setError(null);
    try {
      await onRevoke(link);
      setConfirm(null);
      // The row is gone: move focus to the row that took its place, or the list.
      requestAnimationFrame(() => {
        const rows = listRef.current?.querySelectorAll<HTMLElement>("[data-row-first]");
        (rows?.[Math.min(index, (rows?.length ?? 1) - 1)] ?? listRef.current)?.focus();
      });
    } catch (e) {
      setError({ id: link.id, text: errorText(e) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <section data-slot="shared-links" aria-label="Shared links" className={cn("w-full overflow-hidden rounded-2xl border border-border bg-card text-[13px]", className)}>
      <header className="flex items-baseline gap-2 border-b border-border px-4 py-3">
        <h3 className="font-medium">Shared links</h3>
        <span className="text-[12px] text-muted-foreground tabular-nums">{links.length}</span>
      </header>
      {links.length === 0 ? (
        <p className="px-4 py-8 text-center text-muted-foreground">You haven&apos;t shared any chats. Links you make show up here.</p>
      ) : (
        <ul ref={listRef} tabIndex={-1} className="divide-y divide-border outline-none">
          {links.map((link, i) => (
            <li key={link.id} className="flex flex-col gap-2 px-4 py-3">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                <span className="flex min-w-0 flex-[1_1_12rem] flex-col">
                  {onOpenChat ? (
                    <button type="button" data-row-first onClick={() => onOpenChat(link)} className="w-fit max-w-full truncate rounded-[5px] text-left font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                      {link.title}
                    </button>
                  ) : (
                    <span className="truncate font-medium">{link.title}</span>
                  )}
                  <span className="text-[12px] text-muted-foreground tabular-nums">{`${formatShareDate(link.createdAt)} · ${link.messageCount} ${link.messageCount === 1 ? "message" : "messages"}`}</span>
                </span>
                {confirm !== link.id && (
                  <span className="-mr-1.5 ml-auto flex flex-none items-center gap-0.5">
                    <Button size="xs" variant="ghost" icon={copied === link.id ? I.check : I.copy} aria-label={`Copy link to ${link.title}`} data-row-first={onOpenChat ? undefined : true} onClick={() => copy(link.id, link.url)} />
                    <Button size="xs" variant="ghost" data-revoke={link.id} onClick={() => setConfirm(link.id)} aria-label={`Revoke link to ${link.title}`}>
                      Revoke
                    </Button>
                  </span>
                )}
              </div>
              {confirm === link.id && (
                <div role="group" aria-label={`Revoke link to ${link.title}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-red-500/[0.05] px-3 py-2 text-[12.5px] animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)] dark:bg-red-500/10">
                  <span className="min-w-0 flex-[1_1_12rem]">Anyone with this link loses access.</span>
                  <span className="flex flex-none gap-1.5">
                    <Button size="xs" variant="ghost" disabled={busy === link.id} onClick={() => {
                        setConfirm(null);
                        requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>(`[data-revoke="${link.id}"]`)?.focus());
                      }}
                      autoFocus
                    >
                      Cancel
                    </Button>
                    <Button size="xs" variant="destructive" loading={busy === link.id} onClick={() => revoke(link, i)}>
                      Revoke
                    </Button>
                  </span>
                </div>
              )}
              {error?.id === link.id && <ErrorLine>{error.text}</ErrorLine>}
            </li>
          ))}
        </ul>
      )}
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </section>
  );
}

export default ShareChatDialog;
