"use client";

import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { BarList, Delta, formatDay, LoadError, LoadingBlocks, Nothing, Panel, RangeControl, Stat, whole } from "./shared";
import { itemHref, KIND_LABEL, numberFmt, percentFmt, PROVIDER_LABEL, type Overview, type Range } from "./types";
import { useAdminData } from "./use-admin-data";

/** The range at a glance: totals against the window before, the funnel, sign-ups and copies per day, sign-ins by method, copies by kind, the most copied items. */
export function AdminOverview({ range, onRangeChange }: { range: Range; onRangeChange: (range: Range) => void }) {
  const { data, error, reload } = useAdminData<Overview>(`/overview?days=${range}`);

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-[15px] font-medium">Last {range} days</h2>
      <RangeControl value={range} onChange={onRangeChange} />
    </div>
  );

  if (error)
    return (
      <div className="flex flex-col gap-3">
        {header}
        <LoadError what="the overview" error={error} retry={reload} />
      </div>
    );
  if (!data)
    return (
      <div className="flex flex-col gap-3">
        {header}
        <LoadingBlocks label="Loading the overview" cards={5} />
      </div>
    );

  const t = data.totals;
  const p = data.previous;
  const s = data.starPrompt;
  const days = data.days;
  const f = data.funnel;
  const providerRows = data.signInsByProvider.map((r) => ({ provider: PROVIDER_LABEL[r.provider] ?? r.provider, count: r.count }));
  const kindRows = data.copiesByKind.map((r) => ({ kind: KIND_LABEL[r.kind] ?? r.kind, count: r.count }));
  const steps = [
    { key: "signedIn", label: "Signed in", value: f.signedIn },
    { key: "copied", label: "Copied code", value: f.copied },
    { key: "starShown", label: "Saw the star prompt", value: f.starShown },
    { key: "starClicked", label: "Clicked the star", value: f.starClicked },
  ];

  return (
    <div className="flex flex-col gap-3">
      {header}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="New users" value={numberFmt.format(t.newUsers)} note={<Delta current={t.newUsers} previous={p.newUsers} days={days} />} />
        <Stat label="Active users" value={numberFmt.format(t.activeUsers)} note={<Delta current={t.activeUsers} previous={p.activeUsers} days={days} />} />
        <Stat label="Copies, signed in" value={numberFmt.format(t.copies)} note={<Delta current={t.copies} previous={p.copies} days={days} />} />
        <Stat label="Returning users" value={numberFmt.format(t.returningUsers)} note="active, joined before the range" />
        <Stat label="Star prompt" value={s.shown ? percentFmt.format(s.conversion) : "–"} note={`${s.clicked} clicked of ${s.shown} shown`} />
      </div>
      <p className="text-[12.5px] text-muted-foreground">
        {numberFmt.format(t.users)} users in all · {numberFmt.format(t.admins)} {t.admins === 1 ? "admin" : "admins"} · {t.banned ? `${numberFmt.format(t.banned)} banned` : "none banned"}
      </p>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Funnel">
          <BarList
            label={`From sign-in to star, people in the last ${days} days`}
            rows={steps.map((step, i) => {
              const prev = i > 0 ? steps[i - 1].value : 0;
              return {
                key: step.key,
                label: step.label,
                value: step.value,
                note:
                  i > 0 ? (
                    <span>
                      {" "}
                      · {prev ? percentFmt.format(step.value / prev) : "–"}
                      <span className="sr-only"> of the step before</span>
                    </span>
                  ) : (
                    <span className="sr-only"> people</span>
                  ),
              };
            })}
          />
          <p className="mt-2 text-[12px] text-muted-foreground">Distinct people per step; the percent is the share of the step before.</p>
        </Panel>
        <Panel title="Copies by kind">
          <Chart
            type="donut"
            data={kindRows}
            x="kind"
            series={[{ key: "count", label: "Copies" }]}
            label={`Copies by kind, last ${days} days`}
            height={200}
            legend="values"
            center="total"
            centerLabel="Copies"
            empty={<Nothing>Nothing copied in this range.</Nothing>}
          />
        </Panel>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="New users per day">
          <Chart type="bar" data={data.newUsersPerDay} x="day" series={[{ key: "count", label: "New users", color: "var(--su-accent, #7c6cff)" }]} label={`New users per day, last ${days} days`} height={220} legend={false} formatX={formatDay} format={whole} />
        </Panel>
        <Panel title="Copies per day">
          <Chart type="area" data={data.copiesPerDay} x="day" series={[{ key: "count", label: "Copies" }]} label={`Copies per day, last ${days} days`} height={220} legend={false} curve="linear" fadeArea formatX={formatDay} format={whole} />
        </Panel>
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Panel title="Sign-ins by method">
          <Chart
            type="donut"
            data={providerRows}
            x="provider"
            series={[{ key: "count", label: "Sign-ins" }]}
            label={`Sign-ins by method, last ${days} days`}
            height={200}
            legend="values"
            center="total"
            centerLabel="Sign-ins"
            empty={<Nothing>No sign-ins in this range.</Nothing>}
          />
        </Panel>
        <Panel title="Most copied">
          {data.topItems.length === 0 ? (
            <Nothing>Nothing copied in this range.</Nothing>
          ) : (
            <BarList
              label={`Most copied items, last ${days} days`}
              rows={data.topItems.map((i) => ({
                key: i.item,
                label: i.item,
                href: itemHref(i.item),
                value: i.count,
                note: (
                  <>
                    <span className="sr-only"> copies</span>
                    <span aria-hidden="true">×</span> · {i.users} {i.users === 1 ? "person" : "people"}
                  </>
                ),
              }))}
            />
          )}
        </Panel>
      </div>
    </div>
  );
}
