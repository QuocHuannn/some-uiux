"use client";

import type { ReactNode } from "react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { cn } from "@/lib/some-uiux/utils";
import { PROVIDER_LABEL, type Overview } from "./types";
import { useAdminData } from "./use-admin-data";

const CARD = "rounded-2xl border bg-card p-4 text-card-foreground";
const shortDay = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const formatDay = (d: string) => shortDay.format(new Date(`${d}T00:00:00Z`));
const percent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });
const whole = (v: number) => (Number.isInteger(v) ? String(v) : "");

function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className={CARD}>
      <p className="text-[12.5px] text-muted-foreground">{label}</p>
      <p className="mt-1.5 text-[26px] leading-none font-semibold tracking-[-0.03em] tabular-nums">{value}</p>
      {note && <p className="mt-2 text-[12px] text-muted-foreground">{note}</p>}
    </div>
  );
}

function Panel({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn(CARD, "min-w-0", className)} aria-label={title}>
      <h2 className="mb-3 text-[14px] font-medium">{title}</h2>
      {children}
    </section>
  );
}

/** Thirty days at a glance: totals, sign-ups and copies per day, sign-ins by method, the most copied items, the star prompt. */
export function AdminOverview() {
  const { data, error, reload } = useAdminData<Overview>("/overview");

  if (error) return <Alert tone="danger" title="Couldn't load the overview" action={{ label: "Retry", onClick: reload }}>{error}</Alert>;
  if (!data) {
    return (
      <div role="status" aria-label="Loading the overview" className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-[104px] rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <Skeleton className="h-[300px] rounded-2xl" />
          <Skeleton className="h-[300px] rounded-2xl" />
        </div>
      </div>
    );
  }

  const t = data.totals;
  const s = data.starPrompt;
  const providerRows = data.signInsByProvider.map((p) => ({ provider: PROVIDER_LABEL[p.provider] ?? p.provider, count: p.count }));
  const topMax = Math.max(1, ...data.topItems.map((i) => i.count));

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Users" value={t.users} note={`${t.newUsers} new in ${data.days} days`} />
        <Stat label="Active, 30 days" value={t.activeUsers} note="signed in or copied" />
        <Stat label="Copies, 30 days" value={t.copies} />
        <Stat label="Star prompt" value={s.shown ? percent.format(s.conversion) : "–"} note={`${s.clicked} clicked of ${s.shown} shown`} />
        <Stat label="Admins" value={t.admins} note={t.banned ? `${t.banned} banned` : "none banned"} />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="New users per day">
          <Chart type="bar" data={data.newUsersPerDay} x="day" series={[{ key: "count", label: "New users", color: "var(--su-accent, #7c6cff)" }]} label="New users per day, last 30 days" height={220} legend={false} formatX={formatDay} format={whole} />
        </Panel>
        <Panel title="Copies per day">
          <Chart type="area" data={data.copiesPerDay} x="day" series={[{ key: "count", label: "Copies" }]} label="Copies per day, last 30 days" height={220} legend={false} curve="linear" fadeArea formatX={formatDay} format={whole} />
        </Panel>
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Panel title="Sign-ins by method, 30 days">
          <Chart
            type="donut"
            data={providerRows}
            x="provider"
            series={[{ key: "count", label: "Sign-ins" }]}
            label="Sign-ins by method, last 30 days"
            height={200}
            legend="values"
            center="total"
            centerLabel="Sign-ins"
            empty={<p className="py-10 text-center text-muted-foreground">No sign-ins yet.</p>}
          />
        </Panel>
        <Panel title="Most copied, 30 days">
          {data.topItems.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">Nothing copied yet.</p>
          ) : (
            <ol className="flex flex-col gap-1.5">
              {data.topItems.map((i) => (
                <li key={i.item} className="relative flex items-center gap-3 overflow-hidden rounded-lg px-2.5 py-1.5 text-[13px]">
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 rounded-lg bg-muted" style={{ width: `${(i.count / topMax) * 100}%` }} />
                  <a href={`/docs/${i.item}`} className="relative min-w-0 flex-1 truncate font-medium hover:underline">
                    {i.item}
                  </a>
                  <span className="relative text-muted-foreground tabular-nums">
                    {i.count} <span className="sr-only">copies</span>
                    <span aria-hidden="true">×</span> · {i.users} {i.users === 1 ? "person" : "people"}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  );
}
