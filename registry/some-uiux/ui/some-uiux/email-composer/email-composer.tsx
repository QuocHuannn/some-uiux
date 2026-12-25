"use client";
/* Adapted from Malay146/uibrik (MIT, Copyright (c) 2026 uibrik) components/email-composer/email-composer.tsx at 5752467.
   Rewritten for some-uiux: your own upload and send, a pause before anything leaves in place of an undo after it, checks for
   the classic slips, a draft that survives a failure or a change of mind, and the kit's menu, schedule picker and queue. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { Button } from "@/components/ui/some-uiux/button";
import { GraceSend, type GraceSendHandle, type GraceSendPhase } from "@/components/ui/some-uiux/grace-send/grace-send";
import { SnoozePicker } from "@/components/ui/some-uiux/snooze-picker/snooze-picker";
import { UploadBadge } from "@/components/ui/some-uiux/uploader/uploader";
import { useUploadQueue, type UploadFn } from "@/components/ui/some-uiux/upload-queue/use-upload-queue";
import { fileSize, isAddress, mentionsFile, sameAddress, type MailContact, type MailField } from "./email-composer-utils";
import { RecipientField } from "./recipient-field";

export * from "./email-composer-utils";

export interface MailAttachment {
  name: string;
  /** Bytes. */
  size: number;
  type?: string;
  /** What your `upload` resolved with: an id, a URL. */
  result?: unknown;
}

export interface MailDraft {
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  body: string;
  attachments: MailAttachment[];
  /** When it goes out, or null for right away. */
  sendAt: Date | null;
}

export interface EmailComposerProps {
  /** Sends the message, or books it when `sendAt` is set. Reject to keep the draft on screen with another try. */
  onSend: (draft: MailDraft) => void | Promise<unknown>;
  /** The message as it stands after every change, files that are up included. Save it, and pass it back as `defaultDraft`. Empty once sent or thrown away. */
  onDraftChange?: (draft: MailDraft) => void;
  contacts?: readonly MailContact[];
  /** The sender, shown on the first line. */
  from?: string;
  defaultDraft?: Partial<MailDraft>;
  /** Uploads one file: report 0 to 1, honour the signal, resolve with whatever `onSend` needs. Without it files cannot be attached. */
  upload?: UploadFn<File, unknown>;
  /** All files together, in megabytes. Default 25, what most mail servers take. */
  maxMB?: number;
  /** Offer Send later. Default true. */
  schedule?: boolean;
  /** Zone for Send later. Default the reader's own. */
  timeZone?: string;
  /** Seconds in which Send can still be stopped. Default 5. */
  undoSeconds?: number;
  /** Heading of the card. Default "New message". */
  title?: ReactNode;
  headingLevel?: 2 | 3 | 4;
  /** For times. Default "en-US". */
  locale?: string;
  className?: string;
}

const EMPTY: MailDraft = { to: [], cc: [], bcc: [], subject: "", body: "", attachments: [], sendAt: null };
const LATER = {
  placeholder: "Send later",
  snoozed: "Later",
  menu: "Send later",
  save: "Set time",
  clear: "Send right away",
  gap: "Clocks go forward that night, so {time} does not happen: goes out at {shifted}.",
  repeat: "Clocks go back that night, so {time} happens twice: goes out at the first.",
  announce: "Goes out {when}.",
  cleared: "Goes out right away.",
};

const isPast = (d: Date) => +d <= Date.now();

type Problem = { text: string; focus?: () => void; /** Only a question: sending again goes ahead. */ soft?: "subject" | "file" };

const Clip = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m13 7.2-5.3 5.3a3.1 3.1 0 0 1-4.4-4.4l5.6-5.6a2.1 2.1 0 0 1 2.9 2.9l-5.5 5.6a1 1 0 0 1-1.5-1.5l5-5" />
  </svg>
);
const Bin = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 4.5h10M6.25 4.5V3h3.5v1.5M4.25 4.5l.6 8.5h6.3l.6-8.5M6.9 7v3.5M9.1 7v3.5" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </svg>
);

export function EmailComposer({ onSend, onDraftChange, contacts = [], from, defaultDraft, upload, maxMB = 25, schedule = true, timeZone, undoSeconds = 5, title = "New message", headingLevel = 3, locale = "en-US", className }: EmailComposerProps) {
  const id = useId();
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const root = useRef<HTMLElement>(null);
  const [draft, setDraft] = useState<MailDraft>({ ...EMPTY, ...defaultDraft });
  const [names, setNames] = useState<Record<string, string>>({});
  const [shown, setShown] = useState({ cc: draft.cc.length > 0, bcc: draft.bcc.length > 0 });
  const [problem, setProblem] = useState<Problem | null>(null);
  const [say, setSay] = useState("");
  const [phase, setPhase] = useState<GraceSendPhase>("idle");
  /** What replaced the draft: it was sent, or thrown away (and can come back). */
  const [after, setAfter] = useState<{ kind: "sent"; draft: MailDraft } | { kind: "binned"; draft: MailDraft; /** Files that were still on their way. */ lost: number } | null>(null);
  const busy = phase === "counting" || phase === "pending";
  const send = useRef<GraceSendHandle>(null);
  const inputs = useRef<Partial<Record<MailField, HTMLInputElement | null>>>({});
  const subject = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const attach = useRef<HTMLButtonElement>(null);
  const queue = useUploadQueue<File, unknown>({
    upload: upload ?? (() => Promise.reject(new Error("Files cannot be sent from here."))),
    onDone: (item) => setSay(`${item.file.name} is attached.`),
    onError: (item) => setSay(`${item.file.name} did not upload.`),
  });

  const patch = (p: Partial<MailDraft>) => {
    setDraft((d) => ({ ...d, ...p }));
    setProblem(null);
  };
  const everyone = [...draft.to, ...draft.cc, ...draft.bcc];
  const nameOf = (email: string) => contacts.find((c) => sameAddress(c.email, email))?.name ?? names[email.toLowerCase()] ?? email;

  const add = (field: MailField, list: { email: string; name?: string }[]) => {
    const fresh = list.filter((r, i) => !everyone.some((e) => sameAddress(e, r.email)) && list.findIndex((x) => sameAddress(x.email, r.email)) === i);
    const named = Object.fromEntries(fresh.filter((r) => r.name).map((r) => [r.email.toLowerCase(), r.name!]));
    if (Object.keys(named).length) setNames((n) => ({ ...n, ...named }));
    if (fresh.length) patch({ [field]: [...draft[field], ...fresh.map((r) => r.email)] });
    const again = list.length - fresh.length;
    setSay([fresh.length && `${fresh.map((r) => r.name ?? nameOf(r.email)).join(", ")} added.`, again && `${again === 1 ? `${nameOf(list.find((r) => !fresh.includes(r))!.email)} is` : `${again} people are`} already on the message.`].filter(Boolean).join(" "));
  };
  const remove = (field: MailField, email: string) => {
    patch({ [field]: draft[field].filter((e) => e !== email) });
    setSay(`${nameOf(email)} removed.`);
  };
  const move = (email: string, to: MailField) => {
    const without = (l: string[]) => l.filter((e) => e !== email);
    patch({ to: without(draft.to), cc: without(draft.cc), bcc: without(draft.bcc), [to]: [...without(draft[to]), email] });
    if (to !== "to") setShown((s) => ({ ...s, [to]: true }));
    setSay(`${nameOf(email)} moved to ${to === "to" ? "To" : to === "cc" ? "Cc" : "Bcc"}.`);
  };

  // The Cc and Bcc buttons go away when pressed, so focus goes on to the line they opened.
  const nextFocus = useRef<(() => HTMLElement | null | undefined) | null>(null);
  useLayoutEffect(() => {
    if (!nextFocus.current) return;
    nextFocus.current()?.focus();
    nextFocus.current = null;
  });
  const reveal = (field: "cc" | "bcc") => {
    setShown((s) => ({ ...s, [field]: true }));
    nextFocus.current = () => inputs.current[field];
  };

  /* ── Files ── */
  const files = [
    ...draft.attachments.map((a, i) => ({ id: `kept-${i}-${a.name}`, name: a.name, size: a.size, progress: 1, status: "done" as const, error: undefined })),
    ...queue.items.map((it) => ({ id: it.id, name: it.file.name, size: it.file.size, progress: it.progress, status: it.status, error: it.error })),
  ];
  const addFiles = (list: Iterable<File>) => {
    let room = maxMB * 1_000_000 - files.reduce((n, f) => n + f.size, 0);
    const fits: File[] = [];
    const over: string[] = [];
    for (const f of list) {
      if (f.size <= room) {
        fits.push(f);
        room -= f.size;
      } else over.push(f.name);
    }
    if (fits.length) queue.add(fits);
    setProblem(over.length ? { text: `${over.length === 1 ? `${over[0]} does` : `${over.length} files do`} not fit. All files together can be ${maxMB} MB.` } : null);
  };
  const dropFile = (fileId: string, i: number) => {
    const kept = draft.attachments.findIndex((a, k) => `kept-${k}-${a.name}` === fileId);
    if (kept >= 0) patch({ attachments: draft.attachments.filter((_, k) => k !== kept) });
    else {
      queue.remove(fileId);
      setProblem(null);
    }
    setSay(`${files[i]?.name} removed.`);
    nextFocus.current = () => root.current?.querySelectorAll<HTMLElement>("[data-drop-file]")[Math.min(i, files.length - 2)] ?? attach.current ?? body.current;
  };
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const dragProps = upload && !busy && !after
    ? {
        onDragEnter: (e: DragEvent) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          depth.current++;
          setOver(true);
        },
        onDragOver: (e: DragEvent) => e.dataTransfer.types.includes("Files") && e.preventDefault(),
        onDragLeave: () => {
          depth.current = Math.max(0, depth.current - 1);
          if (!depth.current) setOver(false);
        },
        onDrop: (e: DragEvent) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          depth.current = 0;
          setOver(false);
          addFiles(e.dataTransfer.files);
        },
      }
    : undefined;

  /* ── Sending ── */
  const check = (): Problem | null => {
    const typed = (Object.keys(inputs.current) as MailField[]).find((f) => inputs.current[f]?.value.trim());
    const wrong = everyone.find((e) => !isAddress(e));
    if (wrong) return { text: `“${wrong}” is not a full address.`, focus: () => [...(root.current?.querySelectorAll<HTMLElement>("[data-chip]") ?? [])].find((c) => c.textContent?.includes(wrong))?.focus() };
    // Text still in a field becomes a chip as focus leaves it, which is before Send is pressed; the shortcut has to wait for that.
    if (typed) return { text: "Finish the address you are typing first.", focus: () => inputs.current[typed]?.focus() };
    if (!everyone.length) return { text: "Who is it for? Add someone.", focus: () => inputs.current.to?.focus() };
    if (files.some((f) => f.status === "uploading" || f.status === "queued")) return { text: "Files are still uploading. Send as soon as they are done." };
    const failed = files.find((f) => f.status === "failed" || f.status === "canceled");
    if (failed) return { text: `${failed.name} did not upload. Try it again or take it off.`, focus: () => root.current?.querySelector<HTMLElement>("[data-retry]")?.focus() };
    if (draft.sendAt && isPast(draft.sendAt)) return { text: "The time you chose has passed. Pick another, or send right away." };
    if (!files.length && mentionsFile(draft.subject, draft.body) && problem?.soft !== "file") return { text: "You mention an attachment, but there is none. Send it like this?", soft: "file" };
    if (!draft.subject.trim() && !problem?.soft) return { text: "There is no subject. Send it like this?", soft: "subject" };
    return null;
  };
  /** True when the message may go. Otherwise says why and goes to the place to fix it. */
  const clear = () => {
    const found = check();
    setProblem(found);
    found?.focus?.();
    return !found;
  };
  const outgoing = (): MailDraft => ({
    ...draft,
    attachments: [...draft.attachments, ...queue.items.filter((it) => it.status === "done").map((it) => ({ name: it.file.name, size: it.file.size, type: it.file.type, result: it.result }))],
  });
  const uploaded = queue.items.filter((it) => it.status === "done").length;
  const tell = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    tell.current = () => onDraftChange?.(after ? EMPTY : outgoing());
  });
  const told = useRef({ draft, after, uploaded });
  useEffect(() => {
    const t = told.current;
    if (t.draft === draft && t.after === after && t.uploaded === uploaded) return;
    told.current = { draft, after, uploaded };
    tell.current?.();
  }, [draft, after, uploaded]);
  const sendButton = () => root.current?.querySelector<HTMLElement>("[data-slot=grace-send] button");
  const shortcut = () => {
    if (busy || !clear()) return;
    // From the button, so focus lands on Cancel while the fields rest.
    sendButton()?.focus();
    send.current?.start();
  };
  const note = useRef<HTMLParagraphElement>(null);
  const finish = (next: NonNullable<typeof after>) => {
    if (root.current?.contains(document.activeElement)) nextFocus.current = () => note.current;
    setAfter(next);
    queue.cancelAll();
    queue.clear();
  };
  const start = (from: MailDraft) => {
    setDraft(from);
    setShown({ cc: from.cc.length > 0, bcc: from.bcc.length > 0 });
    setProblem(null);
    setAfter(null);
    nextFocus.current = () => (from.to.length ? body.current : inputs.current.to);
  };
  const when = (d: Date) => new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone }).format(d);
  const blank = !everyone.length && !draft.subject && !draft.body && !files.length;

  if (after) {
    const people = [...after.draft.to, ...after.draft.cc, ...after.draft.bcc];
    const who = people.length > 2 ? `${nameOf(people[0]!)} and ${people.length - 1} others` : people.map(nameOf).join(" and ");
    return (
      <section ref={root} data-slot="email-composer" aria-labelledby={`${id}-t`} className={cn("flex w-full max-w-2xl flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-card px-4 py-3.5 text-card-foreground shadow-xs", className)}>
        <Heading id={`${id}-t`} className="sr-only">
          {title}
        </Heading>
        <p ref={note} tabIndex={-1} className="min-w-0 flex-1 basis-56 text-[14px] leading-relaxed outline-none [overflow-wrap:anywhere]">
          {after.kind === "binned" ? `Draft thrown away.${after.lost ? ` ${after.lost === 1 ? "One file had" : `${after.lost} files had`} not finished uploading and will be missing.` : ""}` : after.draft.sendAt ? `Goes to ${who} on ${when(after.draft.sendAt)}.` : `Sent to ${who}.`}
        </p>
        <div className="flex gap-2">
          {after.kind === "binned" && (
            <Button variant="secondary" onClick={() => start(after.draft)}>
              Bring it back
            </Button>
          )}
          <Button variant={after.kind === "binned" ? "ghost" : "secondary"} onClick={() => start(EMPTY)}>
            Write another
          </Button>
        </div>
      </section>
    );
  }

  const field = (f: MailField, extra?: ReactNode) => (
    <RecipientField key={f} field={f} value={draft[f]} contacts={contacts} names={names} taken={everyone} locale={locale} onAdd={add} onRemove={remove} onMove={move} onSay={setSay} extra={extra} inputRef={(el) => { inputs.current[f] = el; }} />
  );
  return (
    <section
      ref={root}
      data-slot="email-composer"
      aria-labelledby={`${id}-t`}
      {...dragProps}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || !(e.metaKey || e.ctrlKey) || e.repeat) return;
        e.preventDefault();
        shortcut();
      }}
      className={cn("relative flex w-full max-w-2xl flex-col rounded-2xl border bg-card text-card-foreground shadow-xs", className)}
    >
      <div className="flex min-h-11 items-center gap-2 border-b py-1.5 pr-2 pl-4">
        <Heading id={`${id}-t`} className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">
          {title}
        </Heading>
        <Button variant="ghost" size="sm" icon={<Bin />} aria-label="Throw away draft" title="Throw away draft" disabled={busy || blank} onClick={() => finish({ kind: "binned", draft: outgoing(), lost: queue.items.filter((it) => it.status !== "done").length })} />
      </div>

      {/* While it is on its way the message rests: what you see is what goes. */}
      <div inert={busy} className={cn("transition-opacity duration-(--su-dur) motion-reduce:transition-none", busy && "opacity-55")}>
        {from && (
          <div className="flex min-h-10 items-center gap-2 border-b px-4 text-[13px]">
            <span className="w-13 shrink-0 text-muted-foreground">From</span>
            <span className="min-w-0 truncate px-1 text-[14px]">{from}</span>
          </div>
        )}
        {field(
          "to",
          (!shown.cc || !shown.bcc) && (
            <span className="flex shrink-0">
              {(["cc", "bcc"] as const).filter((f) => !shown[f]).map((f) => (
                <Button key={f} variant="ghost" size="sm" className="px-2" onClick={() => reveal(f)}>
                  {f === "cc" ? "Cc" : "Bcc"}
                </Button>
              ))}
            </span>
          ),
        )}
        {shown.cc && field("cc")}
        {shown.bcc && field("bcc")}
        <label className="flex items-center gap-2 border-b pr-2 pl-4 has-[:focus-visible]:shadow-[inset_2px_0_0_var(--ring)]">
          <span className="w-13 shrink-0 text-[13px] text-muted-foreground">Subject</span>
          <input ref={subject} value={draft.subject} onChange={(e) => patch({ subject: e.target.value })} className="h-10 min-w-0 flex-1 bg-transparent px-1 text-[14px] font-medium outline-none pointer-coarse:h-12 pointer-coarse:text-[16px]" />
        </label>
        <textarea
          ref={body}
          value={draft.body}
          aria-label="Message"
          placeholder="Write your message"
          onChange={(e) => patch({ body: e.target.value })}
          onPaste={(e) => {
            if (!upload || !e.clipboardData.files.length) return;
            e.preventDefault();
            addFiles(e.clipboardData.files);
          }}
          className="field-sizing-content block max-h-96 min-h-44 w-full resize-none bg-transparent px-4 py-3.5 text-[14px] leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:shadow-[inset_2px_0_0_var(--ring)] pointer-coarse:text-[16px]"
        />
        {files.length > 0 && (
          <ul aria-label="Files" className="grid gap-1.5 px-3 pb-3 sm:grid-cols-2">
            {files.map((f, i) => {
              const bad = f.status === "failed" || f.status === "canceled";
              const pct = Math.round(f.progress * 100);
              return (
                <li key={f.id} className="relative flex min-w-0 items-center gap-2.5 overflow-hidden rounded-xl border p-1.5 pr-1">
                  <UploadBadge name={f.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] leading-tight font-medium" title={f.name}>
                      {f.name}
                    </span>
                    <span className={cn("mt-0.5 text-[12px] leading-tight tabular-nums", bad ? cn("line-clamp-2", STATE_TEXT.failed) : "block truncate text-muted-foreground")}>{bad ? (f.error ?? "Did not upload") : f.status === "done" ? fileSize(f.size) : f.status === "queued" ? "Waiting" : `${pct}% of ${fileSize(f.size)}`}</span>
                  </span>
                  {bad && (
                    <Button variant="secondary" size="sm" data-retry="" onClick={() => {
                      queue.retry(f.id);
                      setProblem(null);
                      nextFocus.current = () => root.current?.querySelectorAll<HTMLElement>("[data-drop-file]")[i];
                    }}>
                      Try again
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" data-drop-file="" aria-label={`Take off ${f.name}`} icon={<Cross />} onClick={() => dropFile(f.id, i)} />
                  {(f.status === "uploading" || f.status === "queued") && (
                    <span role="progressbar" aria-label={f.name} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="absolute inset-x-0 bottom-0 h-0.5 bg-muted">
                      <span className="block h-full origin-left bg-[color:var(--su-accent,var(--primary))] transition-transform duration-150 ease-linear motion-reduce:transition-none" style={{ transform: `scaleX(${f.progress})` }} />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {problem && (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t px-4 py-2 text-[13px]">
          <p className={cn("min-w-0 flex-1 basis-52 [overflow-wrap:anywhere]", problem.soft ? "text-foreground" : STATE_TEXT.failed)}>{problem.text}</p>
          {problem.soft && (
            <Button size="sm" variant="secondary" onClick={shortcut}>
              Send anyway
            </Button>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-start gap-2 border-t p-2">
        {upload && (
          <>
            <Button ref={attach} variant="ghost" icon={<Clip />} disabled={busy} onClick={() => picker.current?.click()}>
              Attach
            </Button>
            <input
              ref={picker}
              type="file"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </>
        )}
        {schedule && !busy && <SnoozePicker aria-label="When" value={draft.sendAt} onValueChange={(sendAt) => patch({ sendAt })} timeZone={timeZone} locale={locale} messages={LATER} />}
        {/* Checked before the button hears the press, so a message with a problem never starts the countdown. */}
        <div
          className="ml-auto"
          onClickCapture={(e) => {
            if (busy || clear()) return;
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <GraceSend
            ref={send}
            delay={undoSeconds * 1000}
            onPhaseChange={setPhase}
            className="items-end"
            countdownLabel={(s) => (draft.sendAt ? `Booking in ${s}s` : `Sending in ${s}s`)}
            cancelLabel="Stop"
            sendNowLabel={draft.sendAt ? "Book now" : "Send now"}
            pendingLabel={draft.sendAt ? "Booking…" : "Sending…"}
            cancelledText="Stopped. Nothing went out."
            failedText="That did not go through. Your message is still here."
            escapeHint=""
            onSend={async () => {
              const out = outgoing();
              await onSend(out);
              finish({ kind: "sent", draft: out });
            }}
          >
            {draft.sendAt ? "Send later" : "Send"}
          </GraceSend>
        </div>
      </div>

      {over && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-2 z-40 grid place-items-center rounded-xl border-2 border-dashed border-foreground/30 bg-card/95 text-[14px] font-medium">Drop to attach</div>
      )}
      <p role="status" className="sr-only">
        {say}
      </p>
    </section>
  );
}

export default EmailComposer;
