"use client";

import { useState, type ReactNode } from "react";
import { Laptop, Smartphone } from "lucide-react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { useToast } from "@/components/ui/some-uiux/toast";
import { adminDelete } from "@/lib/auth/client";
import { Nothing } from "./shared";
import { EVENT_LABEL, formatDate, formatTime, KIND_LABEL, numberFmt, PROVIDER_LABEL, type AdminEvent, type AdminSession, type UserDetail } from "./types";
import type { UserActions } from "./user-actions";

/**
 * The device in plain words. The Worker stores a coarse label ("Safari on iPhone") instead of the user agent; a raw
 * user agent (older rows) is reduced to the same kind of label. Good enough to recognise a device; not a full parser.
 */
function describeDevice(ua: string | null): { label: string; mobile: boolean } {
  if (!ua) return { label: "Unknown device", mobile: false };
  if (!/Mozilla\/|AppleWebKit|Gecko\//.test(ua)) return { label: ua, mobile: /iPhone|Android/.test(ua) };
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Firefox\/|FxiOS/.test(ua)
        ? "Firefox"
        : /Chrome\/|CriOS/.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : /curl|bot|spider/i.test(ua)
              ? "A script"
              : "A browser";
  const os = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : /Android/.test(ua)
        ? "Android"
        : /CrOS/.test(ua)
          ? "ChromeOS"
          : /Mac OS X|Macintosh/.test(ua)
            ? "macOS"
            : /Windows/.test(ua)
              ? "Windows"
              : /Linux/.test(ua)
                ? "Linux"
                : "";
  return { label: os ? `${browser} on ${os}` : browser, mobile: /iPhone|Android|Mobile/.test(ua) };
}

function eventText(e: AdminEvent): ReactNode {
  if (e.type === "copy_code")
    return (
      <>
        Copied{" "}
        <a href={`/docs/${e.item}`} className="font-medium hover:underline">
          {e.item}
        </a>
        {e.kind && <span className="text-muted-foreground"> · {KIND_LABEL[e.kind] ?? e.kind}</span>}
      </>
    );
  if (e.type === "sign_in") return <>Signed in with {PROVIDER_LABEL[e.provider ?? ""] ?? e.provider ?? "an unknown method"}</>;
  return EVENT_LABEL[e.type];
}

function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t py-4 first:border-t-0 first:pt-1">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-medium">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export interface UserDrawerProps {
  open: boolean;
  onClose: () => void;
  data: UserDetail | null;
  error: string | null;
  reload: () => void;
  selfId: string;
  actions: UserActions;
  /** A session was signed out: refresh the table too. */
  onChanged: () => void;
  onViewEvents: (user: { id: string; email: string }) => void;
}

/** One user in full: profile, stats, active sessions, the items they copy most, recent activity and the admin actions. */
export function UserDrawer({ open, onClose, data, error, reload, selfId, actions, onChanged, onViewEvents }: UserDrawerProps) {
  const toast = useToast();
  const [revoking, setRevoking] = useState<string | null>(null);
  const u = data?.user;

  const revoke = async (s: AdminSession) => {
    setRevoking(s.id);
    try {
      await adminDelete(`/sessions/${encodeURIComponent(s.id)}`);
      toast({ title: `Signed out ${describeDevice(s.userAgent).label}`, tone: "success" });
      reload();
      onChanged();
    } catch (e) {
      toast({ title: "That didn't work", description: (e as Error).message, tone: "danger" });
    } finally {
      setRevoking(null);
    }
  };

  let body: ReactNode;
  if (error) {
    body = (
      <Alert tone="danger" title="Couldn't load this user" action={{ label: "Retry", onClick: reload }}>
        {error}
      </Alert>
    );
  } else if (!data || !u) {
    body = (
      <div role="status" aria-label="Loading the user" className="flex flex-col gap-3 py-2">
        <Skeleton className="h-14 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    );
  } else {
    const self = u.id === selfId;
    const admin = u.role.includes("admin");
    const st = data.stats;
    body = (
      <div className="flex flex-col">
        <Section title="Profile">
          <div className="flex items-center gap-3">
            <Avatar label={u.name || u.email} src={u.image ?? undefined} size="lg" shape="circle" decorative />
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap gap-1">
                {admin ? (
                  <Badge size="sm" tone="accent">
                    Admin
                  </Badge>
                ) : (
                  <Badge size="sm">User</Badge>
                )}
                {u.banned && (
                  <Badge size="sm" tone="danger">
                    Banned
                  </Badge>
                )}
                {u.emailVerified && (
                  <Badge size="sm" tone="success">
                    Email verified
                  </Badge>
                )}
              </div>
              <p className="text-[12.5px] text-muted-foreground">
                Signs in with {u.providers.length ? u.providers.map((p) => PROVIDER_LABEL[p] ?? p).join(", ") : "no linked method"} · joined {formatDate(u.createdAt)}
              </p>
            </div>
          </div>
          {u.banned && (
            <Alert tone="danger" title={u.banExpires ? `Banned until ${formatTime(u.banExpires)}` : "Banned with no end date"}>
              {u.banReason ? `Reason: ${u.banReason}` : "No reason given."}
            </Alert>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            {admin ? (
              <Button size="sm" variant="secondary" disabled={self || actions.busy} onClick={() => void actions.run(u, "demote")}>
                Remove admin
              </Button>
            ) : (
              <Button size="sm" variant="secondary" disabled={actions.busy} onClick={() => void actions.run(u, "promote")}>
                Make admin
              </Button>
            )}
            {u.banned ? (
              <Button size="sm" variant="secondary" disabled={actions.busy} onClick={() => void actions.run(u, "unban")}>
                Unban
              </Button>
            ) : (
              <Button size="sm" variant="secondary" disabled={self || actions.busy} onClick={() => actions.askBan(u)}>
                Ban…
              </Button>
            )}
            <Button size="sm" variant="secondary" disabled={actions.busy} onClick={() => void actions.run(u, "revoke")}>
              Sign out everywhere
            </Button>
            <Button size="sm" variant="destructive" disabled={self || actions.busy} onClick={() => actions.askDelete(u)}>
              Delete…
            </Button>
          </div>
        </Section>

        <Section title="Activity">
          <dl className="grid grid-cols-2 gap-2 text-[13px]">
            {[
              ["Copies", numberFmt.format(st.copies)],
              ["Sign-ins", numberFmt.format(st.signIns)],
              ["First seen", formatDate(st.firstSeen)],
              ["Last seen", formatDate(st.lastSeen)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-muted/60 px-3 py-2">
                <dt className="text-[12px] text-muted-foreground">{k}</dt>
                <dd className="font-medium tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title={`Active sessions (${data.sessions.length})`}>
          {data.sessions.length === 0 ? (
            <Nothing>Not signed in anywhere.</Nothing>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.sessions.map((s) => {
                const device = describeDevice(s.userAgent);
                const Icon = device.mobile ? Smartphone : Laptop;
                return (
                  <li key={s.id} className="flex items-center gap-3 rounded-xl border px-3 py-2">
                    <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium">
                        {device.label}
                        {s.current && (
                          <Badge size="sm" tone="info">
                            This device
                          </Badge>
                        )}
                      </span>
                      <span className="truncate text-[12px] text-muted-foreground">
                        {s.ip && `${s.ip} · `}signed in <time dateTime={s.createdAt}>{formatDate(s.createdAt)}</time> · active{" "}
                        <time dateTime={s.updatedAt}>{formatTime(s.updatedAt)}</time>
                      </span>
                    </div>
                    {!s.current && (
                      <Button size="sm" variant="ghost" loading={revoking === s.id} disabled={revoking !== null && revoking !== s.id} onClick={() => void revoke(s)} aria-label={`Sign out ${device.label}, last active ${formatTime(s.updatedAt)}`}>
                        Sign out
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Most copied">
          {data.topItems.length === 0 ? (
            <Nothing>Nothing copied yet.</Nothing>
          ) : (
            <ol className="flex flex-col gap-1 text-[13px]">
              {data.topItems.map((i) => (
                <li key={i.item} className="flex items-center justify-between gap-3">
                  <a href={`/docs/${i.item}`} className="min-w-0 truncate font-medium hover:underline">
                    {i.item}
                  </a>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {i.count}
                    <span className="sr-only"> copies</span>
                    <span aria-hidden="true">×</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Section>

        <Section
          title="Recent activity"
          action={
            <Button size="sm" variant="ghost" onClick={() => onViewEvents({ id: u.id, email: u.email })}>
              All events
            </Button>
          }
        >
          {data.recent.length === 0 ? (
            <Nothing>No activity yet.</Nothing>
          ) : (
            <ol className="relative ml-1.5 flex flex-col gap-3 border-l pl-4 text-[13px]">
              {data.recent.map((e) => (
                <li key={e.id} className="relative">
                  <span aria-hidden="true" className="absolute top-1.5 -left-[21px] size-2 rounded-full border-2 border-background bg-muted-foreground/60" />
                  <p className="min-w-0 break-words">{eventText(e)}</p>
                  <time dateTime={e.createdAt} className="text-[12px] text-muted-foreground">
                    {formatTime(e.createdAt)}
                  </time>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>
    );
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()} side="right" size="lg" title={u ? u.name || u.email.split("@")[0] : "User"} description={u?.email} label="User details">
      {body}
    </Sheet>
  );
}
