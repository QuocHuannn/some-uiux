"use client";
/**
 * Profile Page: one person's page inside a product. A drawn cover, a large avatar, name, role and a meta line, an About
 * column with the bio and a few counts, and two tabs: a field log grouped by period and the stations they keep, each
 * with a Follow toggle. Edit details opens a sheet from the right; once a save lands, the new values replace the old
 * ones in place and each one that differs glows once. Share copies the public link at a fixed button width.
 *
 * Data comes in through props; local state is limited to what the visitor is doing right now (sheet fields, which
 * stations they follow, copy feedback). Persist through onSave and onFollowChange. Timers are cleared on unmount.
 */

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { Field, Input } from "../input";
import { Sheet } from "../sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs";
import { Textarea } from "../textarea";
import {
  SAMPLE_LOG,
  SAMPLE_PROFILE,
  SAMPLE_STATIONS,
  SAMPLE_STATS,
  type LogKind,
  type ProfileDetails,
  type ProfileLogEntry,
  type ProfileStat,
  type ProfileStation,
  type ProfileTab,
} from "./profile-page-data";

export * from "./profile-page-data";

export interface ProfilePageProps {
  profile?: ProfileDetails;
  stats?: ProfileStat[];
  log?: ProfileLogEntry[];
  stations?: ProfileStation[];
  tab?: ProfileTab;
  defaultTab?: ProfileTab;
  onTabChange?: (tab: ProfileTab) => void;
  /** Stores the new details. A rejection leaves the sheet up and prints the rejection's message; omitted, the save is faked. */
  onSave?: (next: ProfileDetails) => void | Promise<void>;
  onFollowChange?: (stationId: string, followed: boolean) => void;
  /** Copied by Share. Default: https://<link>. */
  shareUrl?: string;
  /** false hides the edit button, for pages viewed by anyone but their owner. Default true. */
  editable?: boolean;
  className?: string;
}

type EditKey = "name" | "role" | "base" | "link" | "bio";
const EDIT_KEYS: EditKey[] = ["name", "role", "base", "link", "bio"];
const BIO_LIMIT = 240;
const NAME_LIMIT = 60;

/** Problems in a draft, keyed by field. Exported for tests and server-side reuse. */
export function profileProblems(d: Pick<ProfileDetails, EditKey>): Partial<Record<EditKey, string>> {
  const out: Partial<Record<EditKey, string>> = {};
  if (!d.name.trim()) out.name = "Add a name so people know whose page this is.";
  else if (d.name.trim().length > NAME_LIMIT) out.name = `Use ${NAME_LIMIT} characters or fewer.`;
  const link = d.link.trim().replace(/^https?:\/\//, "");
  if (link) {
    let host = "";
    try {
      host = /\s/.test(link) ? "" : new URL(`https://${link}`).hostname;
    } catch {
      host = "";
    }
    // Ports and non-ASCII hosts are fine; a bare word without a dot is not an address.
    if (!host.includes(".") || host.startsWith(".") || host.endsWith(".")) out.link = "Use a web address such as example.org/you.";
  }
  if (d.bio.length > BIO_LIMIT) out.bio = `Trim the bio to ${BIO_LIMIT} characters.`;
  return out;
}

const number = (n: number) => n.toLocaleString("en-US");

const NO_PROFILE: ProfileDetails = { name: "", role: "", handle: "", bio: "", base: "", link: "", since: "" };

export function ProfilePage(props: ProfilePageProps) {
  // The sample person shows when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { profile: SAMPLE_PROFILE, stats: SAMPLE_STATS, log: SAMPLE_LOG, stations: SAMPLE_STATIONS });
  return <ProfilePageView key={data === props ? "data" : "sample"} data={data} />;
}

function ProfilePageView({ data }: { data: ProfilePageProps }) {
  const {
    profile: profileProp,
    stats = NONE,
    log = NONE,
    stations = NONE,
    tab,
    defaultTab = "log",
    onTabChange,
    onSave,
    onFollowChange,
    shareUrl,
    editable = true,
    className,
  } = data;
  const [profile, setProfile] = useState(profileProp ?? NO_PROFILE);
  const [seenProp, setSeenProp] = useState(profileProp);
  if (seenProp !== profileProp) {
    setSeenProp(profileProp);
    setProfile(profileProp ?? NO_PROFILE);
  }
  // Lives here, not in the Stations panel, because the panel unmounts while Field log is shown.
  const [followed, setFollowed] = useState<Record<string, boolean>>(() => Object.fromEntries(stations.map((s) => [s.id, !!s.followed])));
  const [seenStations, setSeenStations] = useState(stations);
  if (seenStations !== stations) {
    setSeenStations(stations);
    setFollowed(Object.fromEntries(stations.map((s) => [s.id, !!s.followed])));
  }
  const toggleFollow = (id: string, on: boolean) => {
    setFollowed((f) => ({ ...f, [id]: on }));
    onFollowChange?.(id, on);
  };
  const [innerTab, setInnerTab] = useState<ProfileTab>(defaultTab);
  const tabs = [data.log && "log", data.stations && "stations"].filter((t): t is ProfileTab => !!t);
  const wanted = tab ?? innerTab;
  const current = tabs.includes(wanted) ? wanted : tabs[0];
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState<{ run: number; keys: EditKey[] }>({ run: 0, keys: [] });
  const [status, setStatus] = useState("");
  const headingId = useId();

  const url = shareUrl ?? `https://${profile.link.replace(/^https?:\/\//, "")}`;
  const linkHref = `https://${profile.link.replace(/^https?:\/\//, "")}`;
  const glow = (key: EditKey) => (saved.keys.includes(key) ? saved.run : 0);

  const changeTab = (v: string) => {
    const next = v as ProfileTab;
    if (tab === undefined) setInnerTab(next);
    onTabChange?.(next);
  };

  const commit = (next: ProfileDetails) => {
    const keys = EDIT_KEYS.filter((k) => next[k] !== profile[k]);
    setProfile(next);
    setSaved((s) => ({ run: s.run + 1, keys }));
    setStatus(keys.length ? `Profile saved. Updated ${keys.length === 1 ? "one field" : `${keys.length} fields`}.` : "Profile saved. Nothing changed.");
    setEditing(false);
  };

  return (
    <section aria-label={profileProp ? undefined : "Profile"} aria-labelledby={profileProp && headingId} className={cn("@container w-full max-w-[960px] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground", className)}>
      <Cover />
      <div className="px-4 pb-6 @2xl:px-8">
        {profileProp && <div className="-mt-10 flex items-end justify-between gap-3 @2xl:-mt-12">
          <div className="shrink-0 rounded-full bg-card p-1">
            <Avatar label={profile.name} src={profile.avatarSrc} size="2xl" shape="circle" decorative className="@2xl:size-24 @2xl:text-2xl" />
          </div>
          <div className="flex gap-2 pb-1">
            <ShareButton url={url} />
            {editable && (
              <Button size="sm" icon={<PenIcon />} onClick={() => setEditing(true)} aria-haspopup="dialog">
                Edit details
              </Button>
            )}
          </div>
        </div>}

        {profileProp && <div className="mt-3 min-w-0">
          <h2 id={headingId} className="relative w-fit max-w-full text-xl font-semibold tracking-tight text-balance break-words">
            <Glow run={glow("name")} />
            {profile.name}
          </h2>
          <p className="mt-0.5 text-sm break-words text-muted-foreground">
            <span className="relative">
              <Glow run={glow("role")} />
              {profile.role || "No role yet"}
            </span>
            <span aria-hidden> · </span>
            <span>@{profile.handle}</span>
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-muted-foreground" aria-label="Details">
            {profile.base && (
              <li className="relative flex min-w-0 items-center gap-1.5 break-words">
                <Glow run={glow("base")} />
                <PinIcon />
                {profile.base}
              </li>
            )}
            {profile.link && (
              <li className="relative flex min-w-0 items-center gap-1.5">
                <Glow run={glow("link")} />
                <LinkIcon />
                <a href={linkHref} target="_blank" rel="noreferrer" className={cn("min-w-0 truncate rounded-sm text-foreground underline-offset-4 hover:underline", focusRing)}>
                  {profile.link.replace(/^https?:\/\//, "")}
                </a>
              </li>
            )}
            <li className="flex items-center gap-1.5">
              <CalendarIcon />
              Member since {profile.since}
            </li>
          </ul>
        </div>}

        <div className={cn("mt-6 grid gap-6 @3xl:gap-8", tabs.length > 0 && (profileProp || stats.length > 0) && "@3xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]")}>
          {(profileProp || stats.length > 0) && <aside aria-label="About" className="min-w-0">
            {profileProp && <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">About</h3>}
            {profileProp && <p className="relative mt-2 text-sm leading-relaxed text-pretty break-words">
              <Glow run={glow("bio")} />
              {profile.bio || <span className="text-muted-foreground">No bio yet.</span>}
            </p>}
            {stats.length > 0 && (
              <dl className={cn("grid grid-cols-2 gap-2", profileProp && "mt-4")}>
                {stats.map((s) => (
                  <div key={s.id} className="rounded-xl border border-border bg-muted/40 px-3 py-2">
                    <dt className="text-xs text-muted-foreground">{s.label}</dt>
                    <dd className="mt-0.5 text-base font-semibold tabular-nums">{number(s.value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </aside>}

          {current && <div className="min-w-0">
            <Tabs value={current} onValueChange={changeTab}>
              <TabsList aria-label="Profile sections">
                {data.log && <TabsTrigger value="log" badge={log.length}>
                  Field log
                </TabsTrigger>}
                {data.stations && <TabsTrigger value="stations" badge={stations.length}>
                  Stations
                </TabsTrigger>}
              </TabsList>
              <TabsContent value="log" className="pt-4">
                <FieldLog entries={log} />
              </TabsContent>
              <TabsContent value="stations" className="pt-4">
                <StationList stations={stations} followed={followed} onToggle={toggleFollow} />
              </TabsContent>
            </Tabs>
          </div>}
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>

      <EditSheet open={editing && editable && !!profileProp} profile={profile} onClose={() => setEditing(false)} onSave={onSave} onSaved={commit} />
    </section>
  );
}

/** A one-shot tint behind a value that just changed. Re-runs when `run` changes. */
function Glow({ run }: { run: number }) {
  if (!run) return null;
  return <span key={run} aria-hidden className="pointer-events-none absolute -inset-x-1 -inset-y-0.5 rounded-md bg-primary/15 opacity-0 animate-[su-profile-page-glow_1600ms_ease-out]" />;
}

/** River contours drawn with tokens: no image to load. */
function Cover() {
  return (
    <div aria-hidden className="relative h-28 overflow-hidden bg-muted @2xl:h-40">
      <svg viewBox="0 0 960 160" preserveAspectRatio="none" className="absolute inset-0 size-full text-foreground/10">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path
            key={i}
            d={`M0 ${30 + i * 18} C 160 ${10 + i * 18}, 300 ${70 + i * 16}, 480 ${40 + i * 18} S 780 ${12 + i * 20}, 960 ${44 + i * 16}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={i === 3 ? 2 : 1}
          />
        ))}
      </svg>
      <svg viewBox="0 0 960 160" preserveAspectRatio="none" className="absolute inset-0 size-full text-primary/25">
        <path d="M0 96 C 160 76, 300 130, 480 100 S 780 70, 960 104" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      </svg>
    </div>
  );
}

function ShareButton({ url }: { url: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      ok = false;
    }
    setState(ok ? "copied" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2400);
  };
  const labels = { idle: "Share", copied: "Copied", failed: "Retry" } as const;
  return (
    <>
    <Button size="sm" variant="secondary" icon={state === "copied" ? <CheckIcon /> : state === "failed" ? <WarnIcon /> : <ShareIcon />} onClick={copy} aria-label="Share: copy profile link">
      <span className="inline-grid justify-items-center">
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
          <span key={k} aria-hidden className={cn("col-start-1 row-start-1", k !== state && "invisible")}>
            {labels[k]}
          </span>
        ))}
      </span>
    </Button>
    <span className="sr-only" role="status">
      {state === "copied" ? "Link copied" : state === "failed" ? "The browser blocked the clipboard; press Share to try again" : ""}
    </span>
    </>
  );
}

const KIND_ICON: Record<LogKind, (props: { filled?: boolean }) => ReactNode> = {
  reading: GaugeIcon,
  note: NoteIcon,
  calibrated: LevelIcon,
  flagged: FlagIcon,
  followed: EyeIcon,
};
const KIND_TONE: Record<LogKind, string> = {
  reading: "text-muted-foreground",
  note: "text-muted-foreground",
  calibrated: STATE_TEXT.finished,
  flagged: STATE_TEXT.blocked,
  followed: "text-muted-foreground",
};

function FieldLog({ entries }: { entries: ProfileLogEntry[] }) {
  if (!entries.length) return <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">Nothing logged yet.</p>;
  const groups: { name: string; items: ProfileLogEntry[] }[] = [];
  for (const e of entries) {
    const last = groups[groups.length - 1];
    if (last && last.name === e.group) last.items.push(e);
    else groups.push({ name: e.group, items: [e] });
  }
  return (
    <div className="space-y-5 motion-safe:animate-[su-profile-page-in_220ms_ease-out]">
      {groups.map((g, gi) => (
        <section key={`${g.name}-${gi}`} aria-label={g.name}>
          <h4 className="text-xs font-medium text-muted-foreground">{g.name}</h4>
          <ul className="mt-2 space-y-3">
            {g.items.map((e) => {
              const Icon = KIND_ICON[e.kind];
              return (
                <li key={e.id} className="flex gap-3">
                  <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-border bg-background [&_svg]:size-3.5", KIND_TONE[e.kind])}>
                    <Icon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm break-words">
                      <span className="text-muted-foreground">{e.text}</span> <strong className="font-medium">{e.subject}</strong>
                    </p>
                    {e.detail && <p className="mt-0.5 text-[13px] text-muted-foreground text-pretty break-words">{e.detail}</p>}
                  </div>
                  <span className="shrink-0 pt-0.5 text-xs whitespace-nowrap text-muted-foreground">{e.when}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function StationList({ stations, followed, onToggle }: { stations: ProfileStation[]; followed: Record<string, boolean>; onToggle: (id: string, on: boolean) => void }) {
  if (!stations.length) return <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">No stations yet.</p>;
  return (
    <ul className="grid gap-3 @2xl:grid-cols-2 motion-safe:animate-[su-profile-page-in_220ms_ease-out]">
      {stations.map((s) => {
        const on = followed[s.id] ?? !!s.followed;
        const count = s.followers + (on ? 1 : 0) - (s.followed ? 1 : 0);
        return (
          <li key={s.id} className="flex min-w-0 flex-col rounded-xl border border-border bg-background p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-medium break-words">{s.name}</h4>
                <p className="text-xs text-muted-foreground">{s.river}</p>
              </div>
              <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">{s.access === "public" ? "Public" : "Team only"}</span>
            </div>
            <p className="mt-2 flex-1 text-[13px] text-muted-foreground text-pretty break-words">{s.summary}</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                <span className="flex shrink-0 -space-x-0.5" aria-label={`${s.crew.length} ${s.crew.length === 1 ? "person keeps" : "people keep"} this station`} role="img">
                  {s.crew.slice(0, 3).map((c) => (
                    <span key={c} aria-hidden className="grid size-7 place-items-center rounded-full bg-muted text-[10px] font-medium tracking-tight text-foreground ring-2 ring-background">
                      {c}
                    </span>
                  ))}
                </span>
                <span className="truncate">Updated {s.updated}</span>
              </div>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`Follow ${s.name}, ${number(count)} ${count === 1 ? "follower" : "followers"}`}
                onClick={() => onToggle(s.id, !on)}
                className={cn(
                  "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs tabular-nums transition-colors pointer-coarse:h-9",
                  on ? "border-primary/30 bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                  focusRing,
                )}
              >
                <span key={on ? "on" : "off"} className={cn("inline-flex [&_svg]:size-3.5", on && "motion-safe:animate-[su-profile-page-pop_320ms_cubic-bezier(.34,1.56,.64,1)]")}>
                  <EyeIcon filled={on} />
                </span>
                {number(count)}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function EditSheet({
  open,
  profile,
  onClose,
  onSave,
  onSaved,
}: {
  open: boolean;
  profile: ProfileDetails;
  onClose: () => void;
  onSave?: (next: ProfileDetails) => void | Promise<void>;
  onSaved: (next: ProfileDetails) => void;
}) {
  const formId = useId();
  const ids = { name: useId(), role: useId(), base: useId(), link: useId(), bio: useId() };
  const [draft, setDraft] = useState(profile);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [focusAsk, setFocusAsk] = useState<{ key: EditKey; n: number } | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setDraft(profile);
      setTried(false);
      setSaving(false);
      setError("");
      setFocusAsk(null);
    }
  }
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const alive = useRef(true);
  // Each open and close starts a new attempt; a save that settles for an older attempt is ignored.
  const attempt = useRef(0);
  useEffect(() => {
    attempt.current++;
  }, [open]);
  // Focus the invalid field after the render that adds its message, so it is read with the error.
  useEffect(() => {
    if (focusAsk) document.getElementById(ids[focusAsk.key])?.focus();
    // ids are stable useId values.
  }, [focusAsk]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const problems = profileProblems(draft);
  const shown = tried ? problems : {};
  const set = (k: EditKey) => (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [k]: e.target.value }));

  const close = () => {
    clearTimeout(timer.current);
    onClose();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setTried(true);
    const first = EDIT_KEYS.find((k) => problems[k]);
    if (first) {
      setFocusAsk((f) => ({ key: first, n: (f?.n ?? 0) + 1 }));
      return;
    }
    const next: ProfileDetails = { ...draft, name: draft.name.trim(), role: draft.role.trim(), base: draft.base.trim(), link: draft.link.trim().replace(/^https?:\/\//, ""), bio: draft.bio.trim() };
    setSaving(true);
    setError("");
    const mine = attempt.current;
    try {
      if (onSave) await onSave(next);
      else {
        const { promise, resolve } = Promise.withResolvers<void>();
        timer.current = setTimeout(resolve, 650);
        await promise;
      }
      if (!alive.current || mine !== attempt.current) return;
      setSaving(false);
      onSaved(next);
    } catch (err) {
      if (!alive.current || mine !== attempt.current) return;
      setSaving(false);
      setError(err instanceof Error && err.message ? err.message : "Saving didn't go through. Your edits are still here.");
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => !o && close()}
      title="Your details"
      description="Changes show on your page as soon as they save."
      footer={
        <div className="flex w-full justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={close}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form={formId} loading={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      }
    >
      {open && (
        <form id={formId} noValidate onSubmit={submit} className="space-y-4 py-1">
          {error && (
            <p role="alert" className={cn("rounded-lg border border-current/30 px-3 py-2 text-[13px]", STATE_TEXT.failed)}>
              {error}
            </p>
          )}
          <Field label="Name" id={ids.name} required error={shown.name}>
            <Input id={ids.name} data-autofocus value={draft.name} onChange={set("name")} invalid={!!shown.name} autoComplete="name" />
          </Field>
          <Field label="Role" id={ids.role} optional>
            <Input id={ids.role} value={draft.role} onChange={set("role")} />
          </Field>
          <Field label="Based in" id={ids.base} optional>
            <Input id={ids.base} value={draft.base} onChange={set("base")} />
          </Field>
          <Field label="Website" id={ids.link} optional error={shown.link}>
            <Input id={ids.link} value={draft.link} onChange={set("link")} invalid={!!shown.link} prefix="https://" inputMode="url" autoComplete="url" />
          </Field>
          <Field label="Bio" id={ids.bio} optional error={shown.bio}>
            <Textarea id={ids.bio} value={draft.bio} onChange={set("bio")} invalid={!!shown.bio} count="characters" limit={BIO_LIMIT} remaining minRows={4} />
          </Field>
        </form>
      )}
    </Sheet>
  );
}

/* Icons: 16px, 1.5 stroke, currentColor. */
function Svg({ children, filled }: { children: ReactNode; filled?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4 shrink-0">
      {children}
    </svg>
  );
}
function PenIcon() {
  return <Svg><path d="M10.5 2.5l3 3L6 13H3v-3z" /></Svg>;
}
function ShareIcon() {
  return <Svg><path d="M8 10V2.5M5 5l3-3 3 3M3 9v3.5A1.5 1.5 0 004.5 14h7a1.5 1.5 0 001.5-1.5V9" /></Svg>;
}
function WarnIcon() {
  return <Svg><path d="M8 2.5l6 10.5H2zM8 6.5v3M8 11.25v.25" /></Svg>;
}
function CheckIcon() {
  return <Svg><path d="M3 8.5l3 3 7-7" /></Svg>;
}
function PinIcon() {
  return <Svg><path d="M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 00-9 0C3.5 9.8 8 14 8 14z" /><circle cx="8" cy="6.5" r="1.5" /></Svg>;
}
function LinkIcon() {
  return <Svg><path d="M6.5 9.5l3-3M7 4.5l1-1a2.8 2.8 0 014 4l-1 1M9 11.5l-1 1a2.8 2.8 0 01-4-4l1-1" /></Svg>;
}
function CalendarIcon() {
  return <Svg><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" /></Svg>;
}
function GaugeIcon() {
  return <Svg><path d="M2.5 11a5.5 5.5 0 0111 0M8 11l2.5-3.5" /></Svg>;
}
function NoteIcon() {
  return <Svg><path d="M4 2.5h5.5L12 5v8.5H4zM6 8h4M6 10.5h4" /></Svg>;
}
function LevelIcon() {
  return <Svg><path d="M2 8h12M8 3v10M5.5 5.5h5M5.5 10.5h5" /></Svg>;
}
function FlagIcon() {
  return <Svg><path d="M3.5 14V2.5M3.5 3h8l-1.5 3 1.5 3h-8" /></Svg>;
}
function EyeIcon({ filled }: { filled?: boolean }) {
  return (
    <Svg>
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" />
      <circle cx="8" cy="8" r="2" fill={filled ? "currentColor" : "none"} />
    </Svg>
  );
}
