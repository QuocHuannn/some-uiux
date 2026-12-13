"use client";
/**
 * Original some-uiux design.
 *
 * NotificationPreferences: what reaches you and where, saved as you click. Events in collapsible groups by channels
 * (in-app, email, push, webhook), with a per-group box for each channel. A channel that isn't ready (push without
 * browser permission, a webhook without a URL) says so in its column head and sets up in place: push asks the app to
 * request permission, the webhook takes a URL and can send a test. Pause everything for an hour, until tomorrow
 * morning or a week. Each change saves on its own; a failed save puts the box back and says why.
 *
 * Settings › Notifications (settings-notifications) is the draft-and-Save version with digest and quiet hours.
 */
import { Fragment, useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Badge } from "../badge";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { Dialog } from "../dialog";
import { Field, Input } from "../input";
import { Menu, type MenuItem } from "../menu";

/** `secret`: a webhook signing secret from onSetup, shown once with Copy before the dialog closes. */
export type NotifyResult = { ok: true; message?: string; secret?: string } | { ok: false; error: string };

export type NotifyChannelKind = "in-app" | "email" | "push" | "webhook";

export interface NotifyChannel {
  id: string;
  label: string;
  kind: NotifyChannelKind;
  /** "ready" (default), "setup" (needs set up before it can be used) or "blocked" (the user denied it in the browser). */
  status?: "ready" | "setup" | "blocked";
  /** Where it goes, e.g. the email address or the webhook host. */
  target?: string;
}

export interface NotifyEvent {
  id: string;
  label: string;
  description?: string;
  /** The group heading the row sits under. */
  group: string;
  /** Channels this event can use. Default: all. */
  channels?: string[];
  /** Always on everywhere it's offered (security alerts). */
  required?: boolean;
}

/** eventId → the channel ids that are on. */
export type NotifyMatrix = Record<string, string[]>;

export interface NotifyChange {
  /** The cells that changed, each with its new state. */
  cells: { event: string; channel: string; on: boolean }[];
}

export interface NotificationPreferencesProps {
  channels: NotifyChannel[];
  events: NotifyEvent[];
  /** The saved matrix. The component keeps its own copy and applies changes at once. */
  defaultValue: NotifyMatrix;
  /** Saves one change (a cell, or a whole group column). Resolve { ok: false } to put the boxes back. */
  onChange: (change: NotifyChange, next: NotifyMatrix) => Promise<NotifyResult>;
  /** Sets up a channel. For a webhook, `url` is what the user typed; resolve { ok: true, secret } to show the signing secret once. */
  onSetup?: (channelId: string, url?: string) => Promise<NotifyResult>;
  /** Sends a test to a webhook URL before it is saved. */
  onTestWebhook?: (url: string) => Promise<NotifyResult>;
  /** ISO date notifications are paused until, or null. */
  pausedUntil?: string | null;
  /** Pauses until a date (ISO), or resumes with null. Without it, the Pause menu is hidden. */
  onPause?: (until: string | null) => Promise<NotifyResult>;
  /** After the paused time in the banner. Default "Security alerts still come through." when any event is required, else nothing. */
  pausedNote?: ReactNode;
  /** Groups that start collapsed. */
  defaultCollapsed?: string[];
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ChevronIcon = ({ open }: { open: boolean }) => (
  <svg {...svg} className={cn("size-3.5 transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", open ? "rotate-90" : "rotate-0")}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>
);
const PauseIcon = () => (
  <svg {...svg}>
    <path d="M6 3.5v9M10 3.5v9" />
  </svg>
);
const LockIcon = () => (
  <svg {...svg} className="size-3">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5.5a2.5 2.5 0 0 1 5 0V7" />
  </svg>
);

const noSubscribe = () => () => {};
const timeFmt = new Intl.DateTimeFormat("en", { weekday: "short", hour: "numeric", minute: "2-digit" });

/** The pause choices, computed when the menu is used (never during render). */
function pauseUntil(choice: string, from = new Date()): string {
  const d = new Date(from);
  if (choice === "1h") d.setHours(d.getHours() + 1);
  else if (choice === "morning") {
    d.setDate(d.getDate() + 1);
    d.setHours(8, 0, 0, 0);
  } else if (choice === "week") d.setDate(d.getDate() + 7);
  return d.toISOString();
}

async function settleNotify(p: Promise<NotifyResult>): Promise<NotifyResult> {
  try {
    return await p;
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.message ? e.message : "Could not reach the server." };
  }
}

/** Applies cell changes to a matrix without touching the rest. */
export function applyCells(m: NotifyMatrix, cells: NotifyChange["cells"]): NotifyMatrix {
  const next: NotifyMatrix = { ...m };
  for (const { event, channel, on } of cells) {
    const set = new Set(next[event] ?? []);
    if (on) set.add(channel);
    else set.delete(channel);
    next[event] = [...set];
  }
  return next;
}

export function NotificationPreferences({
  channels,
  events,
  defaultValue,
  onChange,
  onSetup,
  onTestWebhook,
  pausedUntil: pausedProp = null,
  onPause,
  defaultCollapsed = [],
  pausedNote: pausedNoteProp,
  title = "Notifications",
  description = "Choose what reaches you, and where. Changes save as you go.",
  className,
}: NotificationPreferencesProps) {
  const ids = { heading: useId(), table: useId() };
  const [matrix, setMatrix] = useState(defaultValue);
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);
  const [collapsed, setCollapsed] = useState<string[]>(defaultCollapsed);
  const [paused, setPaused] = useState<string | null>(pausedProp);
  const [pauseBusy, setPauseBusy] = useState(false);
  const [setupFor, setSetupFor] = useState<NotifyChannel | null>(null);
  const [setupBusy, setSetupBusy] = useState<string | null>(null);
  const pendingSaves = useRef(0);
  const pausedNote = pausedNoteProp === undefined ? (events.some((e) => e.required) ? "Security alerts still come through." : null) : pausedNoteProp;
  // After a channel is set up its Set up button unmounts: move focus to the channel's first box (or the table) instead of the page.
  const pendingFocus = useRef<string | null>(null);
  const focusWait = useRef<NotifyChannel[] | null>(null);
  const root = useRef<HTMLElement>(null);
  const region = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = pendingFocus.current;
    if (!id || setupFor || setupBusy) return;
    const target = root.current?.querySelector<HTMLInputElement>(`[data-channel="${CSS.escape(id)}"] input:not(:disabled)`);
    if (target) target.focus({ preventScroll: true });
    // First try: the table holds focus until the parent passes the channel as ready (one channels update at most).
    else if (!focusWait.current) region.current?.focus({ preventScroll: true });
    if (target || (focusWait.current && focusWait.current !== channels)) {
      pendingFocus.current = null;
      focusWait.current = null;
    } else focusWait.current = channels;
  });
  // Local times only after mount: the server and the browser may sit in different time zones.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [seenPaused, setSeenPaused] = useState(pausedProp);
  if (seenPaused !== pausedProp) {
    setSeenPaused(pausedProp);
    setPaused(pausedProp);
  }

  const ready = (c: NotifyChannel) => (c.status ?? "ready") === "ready";
  const offered = (e: NotifyEvent) => e.channels ?? channels.map((c) => c.id);
  const isOn = (e: NotifyEvent, c: string) => (e.required ? offered(e).includes(c) : (matrix[e.id] ?? []).includes(c));

  const groups: { name: string; rows: NotifyEvent[] }[] = [];
  for (const e of events) {
    const g = groups.find((x) => x.name === e.group);
    if (g) g.rows.push(e);
    else groups.push({ name: e.group, rows: [e] });
  }

  const save = async (cells: NotifyChange["cells"], label: string) => {
    if (cells.length === 0) return;
    const before = matrix;
    const next = applyCells(matrix, cells);
    setMatrix(next);
    pendingSaves.current++;
    setStatus({ text: "Saving…" });
    const r = await settleNotify(onChange({ cells }, next));
    pendingSaves.current--;
    if (!r.ok) {
      // Put back only these cells, so a later successful change isn't lost.
      setMatrix((m) => applyCells(m, cells.map((c) => ({ ...c, on: (before[c.event] ?? []).includes(c.channel) }))));
      return setStatus({ text: `Couldn't save ${label}: ${r.error}`, error: true });
    }
    if (pendingSaves.current === 0) setStatus({ text: r.message ?? `Saved ${label}.` });
  };

  const setup = async (c: NotifyChannel) => {
    if (!onSetup) return;
    if (c.kind === "webhook") return setSetupFor(c);
    setSetupBusy(c.id);
    const r = await settleNotify(onSetup(c.id));
    setSetupBusy(null);
    if (r.ok) pendingFocus.current = c.id;
    setStatus(r.ok ? { text: r.message ?? `${c.label} is on.` } : { text: r.error, error: true });
  };

  const pause = async (until: string | null) => {
    if (!onPause) return;
    setPauseBusy(true);
    const r = await settleNotify(onPause(until));
    setPauseBusy(false);
    if (!r.ok) return setStatus({ text: r.error, error: true });
    setPaused(until);
    setStatus({ text: until ? `Paused until ${timeFmt.format(new Date(until))}.` : "Notifications resumed." });
  };

  const pauseItems: MenuItem[] = [
    { id: "1h", label: "For 1 hour" },
    { id: "morning", label: "Until tomorrow, 8:00" },
    { id: "week", label: "For a week" },
  ];

  return (
    <section ref={root} aria-labelledby={ids.heading} className={cn("min-w-0 rounded-xl border bg-card text-card-foreground", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0 flex-1 basis-60">
          <h2 id={ids.heading} className="text-[15px] font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        {onPause && !paused && (
          <Menu
            aria-label="Pause notifications"
            align="end"
            items={pauseItems}
            onSelect={(item) => void pause(pauseUntil(item.id))}
            trigger={
              <Button size="sm" variant="secondary" icon={<PauseIcon />} loading={pauseBusy}>
                Pause all
              </Button>
            }
          />
        )}
      </div>

      {paused && (
        <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/[0.07] px-3 py-2 text-[13px] sm:mx-5">
          <span className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className="text-amber-700 dark:text-amber-300 [&_svg]:size-3.5">
              <PauseIcon />
            </span>
            <span>
              Paused{mounted && (
                <>
                  {" "}until <span className="font-medium">{timeFmt.format(new Date(paused))}</span>
                </>
              )}
              .{pausedNote && <> {pausedNote}</>}
            </span>
          </span>
          <Button size="xs" variant="secondary" loading={pauseBusy} onClick={() => void pause(null)}>
            Resume
          </Button>
        </div>
      )}

      <div className={cn("px-4 py-4 sm:px-5", paused && "opacity-70")}>
        <div ref={region} className="relative overflow-x-auto overscroll-x-contain rounded-lg border" role="region" aria-labelledby={ids.heading} tabIndex={0}>
          <table id={ids.table} className="w-full min-w-[440px] border-collapse text-[13px]">
            <caption className="sr-only">Notifications by event and channel</caption>
            <thead>
              <tr className="border-b bg-muted/40">
                <th scope="col" className="sticky left-0 z-[1] bg-[color-mix(in_srgb,var(--muted)_40%,var(--card))] py-2 pr-2 pl-3 text-left text-[12px] font-medium text-muted-foreground">
                  Event
                </th>
                {channels.map((c) => (
                  <th key={c.id} scope="col" className="w-[64px] px-1 py-2 sm:w-[76px] text-center align-top text-[12px] font-medium">
                    <div>{c.label}</div>
                    {!ready(c) &&
                      (c.status === "blocked" ? (
                        <span className="mt-0.5 block text-[11px] font-normal text-amber-700 dark:text-amber-300">Blocked</span>
                      ) : onSetup ? (
                        <button
                          type="button"
                          onClick={() => void setup(c)}
                          disabled={setupBusy === c.id}
                          className="mt-0.5 rounded-[4px] text-[11px] font-normal text-[color:var(--su-accent,var(--primary))] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid disabled:opacity-60"
                          aria-label={`Set up ${c.label}`}
                        >
                          {setupBusy === c.id ? "Setting up…" : "Set up"}
                        </button>
                      ) : (
                        <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">Off</span>
                      ))}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => {
                const open = !collapsed.includes(g.name);
                const editable = g.rows.filter((e) => !e.required);
                const onCount = g.rows.reduce((n, e) => n + channels.filter((c) => ready(c) && isOn(e, c.id)).length, 0);
                return (
                  <Fragment key={g.name}>
                    <tr className="border-b bg-muted/20">
                      <th scope="rowgroup" className="sticky left-0 z-[1] bg-[color-mix(in_srgb,var(--muted)_20%,var(--card))] py-1.5 pr-2 pl-1.5 text-left">
                        <button
                          type="button"
                          aria-expanded={open}
                          onClick={() => setCollapsed((c) => (open ? [...c, g.name] : c.filter((x) => x !== g.name)))}
                          className="flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[12.5px] font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
                        >
                          <ChevronIcon open={open} />
                          {g.name}
                          <span className="font-normal text-muted-foreground tabular-nums">· {onCount} on</span>
                        </button>
                      </th>
                      {channels.map((c) => {
                        const rows = editable.filter((e) => offered(e).includes(c.id));
                        if (rows.length === 0 || !ready(c)) return <td key={c.id} />;
                        const n = rows.filter((e) => isOn(e, c.id)).length;
                        return (
                          <td key={c.id} className="px-1 py-1.5 text-center">
                            <div className="flex justify-center">
                              <Checkbox
                                size="sm"
                                aria-label={`${c.label} for every ${g.name} event`}
                                checked={n === rows.length}
                                indeterminate={n > 0 && n < rows.length}
                                onChange={() => {
                                  const on = n < rows.length;
                                  void save(
                                    rows.filter((e) => isOn(e, c.id) !== on).map((e) => ({ event: e.id, channel: c.id, on })),
                                    `${g.name} by ${c.label.toLowerCase()}`,
                                  );
                                }}
                              />
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                    {open &&
                      g.rows.map((e) => (
                        <tr key={e.id} className="border-b last:border-0">
                          <th scope="row" className="sticky left-0 z-[1] min-w-[160px] bg-card py-2 pr-2 pl-3 text-left font-normal sm:pl-8">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              <span className="font-medium">{e.label}</span>
                              {e.required && (
                                <Badge size="sm" tone="neutral" icon={<LockIcon />}>
                                  Required
                                </Badge>
                              )}
                            </div>
                            {e.description && <div className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{e.description}</div>}
                          </th>
                          {channels.map((c) => {
                            const can = offered(e).includes(c.id);
                            return (
                              <td key={c.id} className="px-1 py-2 text-center">
                                {can ? (
                                  <div className="flex justify-center" data-channel={c.id}>
                                    <Checkbox
                                      size="sm"
                                      aria-label={`${e.label} by ${c.label}`}
                                      checked={ready(c) && isOn(e, c.id)}
                                      disabled={e.required || !ready(c)}
                                      onChange={(ev) => void save([{ event: e.id, channel: c.id, on: ev.target.checked }], `${e.label} by ${c.label.toLowerCase()}`)}
                                    />
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground/60">
                                    <span aria-hidden="true">–</span>
                                    <span className="sr-only">{`${c.label} not offered for ${e.label}`}</span>
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-b-xl border-t bg-muted/40 px-4 py-3 text-[12.5px] text-muted-foreground sm:px-5">
        <span role="status" aria-live="polite" className={cn("min-w-0", status?.error && "text-red-600 dark:text-red-400")}>
          {status?.text ?? "Changes save as you go."}
        </span>
        <span className="min-w-0 truncate">
          {channels
            .filter((c) => c.target && ready(c))
            .map((c) => `${c.label}: ${c.target}`)
            .join(" · ")}
        </span>
      </div>

      {setupFor && (
        <WebhookDialog
          channel={setupFor}
          onTest={onTestWebhook}
          onSave={(url) => settleNotify(onSetup ? onSetup(setupFor.id, url) : Promise.resolve({ ok: true }))}
          onClose={(msg) => {
            if (msg) pendingFocus.current = setupFor.id;
            setSetupFor(null);
            if (msg) setStatus({ text: msg });
          }}
        />
      )}
    </section>
  );
}

function WebhookDialog({ channel, onTest, onSave, onClose }: { channel: NotifyChannel; onTest?: (url: string) => Promise<NotifyResult>; onSave: (url: string) => Promise<NotifyResult>; onClose: (message?: string) => void }) {
  const id = useId();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState<"test" | "save" | null>(null);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const [done, setDone] = useState<{ message: string; secret: string } | null>(null);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const secretInput = useRef<HTMLInputElement>(null);

  const check = (): string | null => {
    try {
      const u = new URL(url.trim());
      if (u.protocol !== "https:") return "Use an https:// address.";
      return null;
    } catch {
      return "Enter a full URL, like https://hooks.example.com/notify.";
    }
  };

  const test = async () => {
    if (!onTest) return;
    const bad = check();
    if (bad) return setNote({ text: bad, error: true });
    setBusy("test");
    const r = await settleNotify(onTest(url.trim()));
    setBusy(null);
    setNote(r.ok ? { text: r.message ?? "Test sent. Check the receiving end." } : { text: r.error, error: true });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const bad = check();
    if (bad) return setNote({ text: bad, error: true });
    setBusy("save");
    const r = await settleNotify(onSave(url.trim()));
    setBusy(null);
    if (!r.ok) return setNote({ text: r.error, error: true });
    const message = r.message ?? `${channel.label} connected.`;
    if (r.secret) setDone({ message, secret: r.secret });
    else onClose(message);
  };

  const copySecret = async () => {
    if (!done) return;
    try {
      await navigator.clipboard.writeText(done.secret);
      setCopied("yes");
    } catch {
      secretInput.current?.select();
      setCopied("failed");
    }
  };

  if (done)
    return (
      <Dialog
        open
        onOpenChange={(o) => !o && onClose(done.message)}
        title="Save the signing secret"
        description="Each request carries a signature made with this secret, so your endpoint can check it came from us. It's shown only this once."
        size="sm"
        sheet
        footer={<Button onClick={() => onClose(done.message)}>Done</Button>}
      >
        <div className="grid gap-1.5 pb-2">
          <label htmlFor={`${id}-secret`} className="text-[13px] font-medium">
            Signing secret
          </label>
          <div className="flex gap-2">
            <Input ref={secretInput} id={`${id}-secret`} readOnly value={done.secret} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 font-mono text-[12.5px]" />
            <Button variant="secondary" data-autofocus onClick={() => void copySecret()}>
              {copied === "yes" ? "Copied" : "Copy"}
            </Button>
          </div>
          <p role="status" aria-live="polite" className={cn("text-[12.5px] text-muted-foreground", copied === "failed" && "text-red-600 dark:text-red-400")}>
            {copied === "failed" ? "Couldn't copy. The secret is selected: press ⌘C or Ctrl+C." : copied === "yes" ? "Copied. Store it with your endpoint's settings." : "Copy it now; you can make a new one later, but not see this one again."}
          </p>
        </div>
      </Dialog>
    );

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && busy === null && onClose()}
      title={`Connect ${channel.label.toLowerCase()}`}
      description="We'll POST a JSON body to this address for every event you tick in this column."
      size="sm"
      sheet
      footer={
        <>
          {onTest && (
            <Button variant="ghost" onClick={() => void test()} loading={busy === "test"} disabled={busy === "save"} className="mr-auto">
              Send test
            </Button>
          )}
          <Button variant="ghost" onClick={() => onClose()} disabled={busy !== null}>
            Cancel
          </Button>
          <Button type="submit" form={`${id}-form`} loading={busy === "save"} disabled={busy === "test"}>
            Connect
          </Button>
        </>
      }
    >
      <form id={`${id}-form`} onSubmit={submit} noValidate className="pb-2">
        <Field label="Webhook URL" id={id} error={note?.error ? note.text : undefined} hint={note && !note.error ? <span role="status">{note.text}</span> : "Use an https endpoint you control."}>
          <Input id={id} data-autofocus type="url" inputMode="url" autoComplete="off" spellCheck={false} placeholder="https://hooks.example.com/notify" value={url} onChange={(e) => (setUrl(e.target.value), setNote(null))} invalid={Boolean(note?.error)} disabled={busy !== null} className="font-mono text-[12.5px]" />
        </Field>
      </form>
    </Dialog>
  );
}
