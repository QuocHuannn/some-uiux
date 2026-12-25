"use client";

import { Badge } from "@/components/ui/some-uiux/badge";
import { Progress } from "@/components/ui/some-uiux/progress";
import { formatDay, LoadError, LoadingBlocks, Panel, Stat } from "./shared";
import { numberFmt, PROVIDER_LABEL, type SystemReport } from "./types";
import { useAdminData } from "./use-admin-data";

const TABLES: [keyof SystemReport["tables"], string][] = [
  ["users", "Users"],
  ["sessions", "Sessions"],
  ["accounts", "Linked sign-ins"],
  ["events", "Events"],
  ["hits", "Anonymous daily totals"],
  ["verifications", "Pending verifications"],
  ["rateLimits", "Rate-limit counters"],
  ["audit", "Audit entries"],
];

const TRANSPORT: Record<SystemReport["config"]["mailTransport"], string> = { smtp: "SMTP", cloudflare: "Cloudflare Email", none: "Not configured" };

/** Health and configuration of the auth Worker, read-only: mail quota, sessions, table sizes, sign-in methods, admins, settings. */
export function AdminSystem() {
  const { data, error, reload } = useAdminData<SystemReport>("/system");

  if (error) return <LoadError what="system health" error={error} retry={reload} />;
  if (!data) return <LoadingBlocks label="Loading system health" cards={4} />;

  const m = data.mail;
  const share = m.cap > 0 ? m.sentToday / m.cap : 0;
  const tone = share >= 1 ? "danger" : share >= 0.8 ? "warning" : "success";
  const c = data.config;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <section className="col-span-2 min-w-0 rounded-2xl border bg-card p-4 text-card-foreground" aria-label="Mail sent today">
          <Progress
            label="Mail sent today"
            value={m.sentToday}
            max={Math.max(1, m.cap)}
            tone={tone}
            valueLabel="top"
            format={() => `${numberFmt.format(m.sentToday)} of ${numberFmt.format(m.cap)}`}
            helper={share >= 1 ? "The daily cap is reached: sign-in links wait until tomorrow (UTC)." : share >= 0.8 ? "Close to the daily cap." : `Day ${formatDay(m.day)} (UTC); the count resets at midnight UTC.`}
          />
        </section>
        <Stat label="Active sessions" value={numberFmt.format(data.sessions.active)} note={`${numberFmt.format(data.sessions.users)} ${data.sessions.users === 1 ? "person" : "people"} signed in`} />
        <Stat label="Admins" value={numberFmt.format(data.admins.length)} note={`${data.admins.filter((a) => a.hasAccount).length} with an account`} />
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <Panel title="Table sizes">
          <dl className="flex flex-col divide-y text-[13px]">
            {TABLES.map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-3 py-1.5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium tabular-nums">{numberFmt.format(data.tables[key])}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel title="Sign-in methods">
          <ul className="flex flex-col gap-2 text-[13px]">
            {["github", "google"].map((p) => {
              const on = data.providers.social.includes(p);
              return (
                <li key={p} className="flex items-center justify-between gap-3">
                  <span>{PROVIDER_LABEL[p] ?? p}</span>
                  <Badge size="sm" tone={on ? "success" : "neutral"}>
                    {on ? "On" : "Off"}
                  </Badge>
                </li>
              );
            })}
            {data.providers.social
              .filter((p) => p !== "github" && p !== "google")
              .map((p) => (
                <li key={p} className="flex items-center justify-between gap-3">
                  <span>{PROVIDER_LABEL[p] ?? p}</span>
                  <Badge size="sm" tone="success">
                    On
                  </Badge>
                </li>
              ))}
            <li className="flex items-center justify-between gap-3">
              <span>Email link (everyone)</span>
              <Badge size="sm" tone={data.providers.magicLink ? "success" : "neutral"}>
                {data.providers.magicLink ? "On" : "Admins only"}
              </Badge>
            </li>
          </ul>
        </Panel>
        <Panel title="Admins">
          {data.admins.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-muted-foreground">No admins configured.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-[13px]">
              {data.admins.map((a) => (
                <li key={a.email} className="flex flex-col gap-1">
                  <span className="truncate font-medium">{a.email}</span>
                  <span className="flex flex-wrap gap-1">
                    <Badge size="sm" tone={a.configured ? "accent" : "neutral"}>
                      {a.configured ? "In ADMIN_EMAILS" : "Role only"}
                    </Badge>
                    <Badge size="sm" tone={a.hasAccount ? "success" : "warning"}>
                      {a.hasAccount ? "Has an account" : "No account yet"}
                    </Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <Panel title="Configuration">
        <dl className="grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2">
          {[
            ["Site URL", c.siteUrl],
            ["Reply-to address", c.replyTo ?? "Not set"],
            ["Mail transport", TRANSPORT[c.mailTransport] ?? c.mailTransport],
            ["SMTP host", c.smtpHost ?? "–"],
          ].map(([k, v]) => (
            <div key={k} className="flex min-w-0 flex-col">
              <dt className="text-[12px] text-muted-foreground">{k}</dt>
              <dd className="font-medium break-all">{v}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </div>
  );
}
