"use client";

import { useId } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ownerKey } from "../import-core";
import type { AssignResult, Member, OwnerFallback, OwnerPlan, OwnerRule, Unresolved } from "../import-core";

/**
 * Owner Rules: every imported contact gets an owner: from the file, one person, a round robin or by a field, with a
 * fallback. Owner values that match nobody, match two people or name someone who left are listed with their rows,
 * never given to you by accident.
 */
export interface OwnerRulesProps {
  /** id, name, email and active. Inactive members are never given rows. */
  members: Member[];
  /** rules, fallback, aliases and reassignExisting. */
  plan: OwnerPlan;
  onPlanChange: (plan: OwnerPlan) => void;
  /** From assignOwners(rows, plan, members), so the split matches the import. */
  result: AssignResult;
  /** Offers From the file. Default true. */
  hasOwnerColumn?: boolean;
  /** Fields and their values with counts, for By a field. Default []. */
  byField?: { key: string; label: string; values: { value: string; count: number }[] }[];
  /** Matched rows that update a contact; offers the reassign switch. Default 0. */
  updating?: number;
  className?: string;
}

type Method = OwnerRule["type"];

const card = "rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

const rows = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "row" : "rows"}`;

/** Why an owner value is listed: "Matches more than one member: Sam Okoro or Sam Reyes". */
export function unresolvedReason(u: Unresolved, members: Member[]): string {
  if (u.reason === "unmatched") return "Not a member";
  if (u.reason === "inactive") return "No longer active";
  return `Matches more than one member: ${u.candidates.map((id) => members.find((m) => m.id === id)?.name ?? id).join(" or ")}`;
}

export function OwnerRules({ members, plan, onPlanChange, result, hasOwnerColumn = true, byField = [], updating = 0, className }: OwnerRulesProps) {
  const ids = useId();
  const active = members.filter((m) => m.active);
  const rule: OwnerRule = plan.rules[0] ?? { type: hasOwnerColumn ? "file" : "round-robin", members: active.map((m) => m.id) };
  const method = rule.type;

  const setRules = (rules: OwnerRule[]) => onPlanChange({ ...plan, rules });
  const setMethod = (next: Method) => {
    if (next === method) return;
    if (next === "file") setRules([{ type: "file" }]);
    else if (next === "one") setRules([{ type: "one", member: active[0]?.id ?? "" }]);
    else if (next === "round-robin") setRules([{ type: "round-robin", members: active.map((m) => m.id) }]);
    else setRules([{ type: "field", field: byField[0]?.key ?? "", map: {} }]);
  };
  const methods = [
    ...(hasOwnerColumn ? [{ value: "file", label: "From the file" }] : []),
    { value: "one", label: "One person" },
    { value: "round-robin", label: "Round robin" },
    ...(byField.length ? [{ value: "field", label: "By a field" }] : []),
  ];

  const fallbackValue = plan.fallback.type === "member" ? `member:${plan.fallback.member}` : plan.fallback.type;
  const setFallback = (v: string) => {
    const fallback: OwnerFallback = v.startsWith("member:") ? { type: "member", member: v.slice(7) } : v === "none" ? { type: "none" } : { type: "round-robin" };
    onPlanChange({ ...plan, fallback });
  };

  const setAlias = (u: Unresolved, member: string) => {
    const aliases = { ...plan.aliases };
    if (member) aliases[ownerKey(u.value)] = member;
    else delete aliases[ownerKey(u.value)];
    onPlanChange({ ...plan, aliases });
  };

  const open = result.unresolved.filter((u) => !u.alias);
  const openRows = open.reduce((n, u) => n + u.lines.length, 0);
  const nobody = result.total - result.split.reduce((n, s) => n + s.count, 0);
  const memberOptions = active.map((m) => ({ value: m.id, label: m.name }));

  return (
    <div className={cn("flex w-full flex-col gap-4 text-[13.5px] text-foreground", className)}>
      <section className={cn(card, "px-5 pt-[15px] pb-[15px]")} aria-labelledby={`${ids}-how`}>
        <h3 id={`${ids}-how`} className="text-[13.5px] leading-5 font-medium">
          How owners are set
        </h3>
        <SegmentedControl aria-label="How owners are set" className="mt-[9px] w-full" options={methods} value={method} onValueChange={(v) => setMethod(v as Method)} />

        {rule.type === "one" && (
          <div className="mt-4 flex items-center gap-3">
            <label htmlFor={`${ids}-one`} className="text-muted-foreground">
              Every contact goes to
            </label>
            <Select id={`${ids}-one`} className="w-[240px]" options={memberOptions} value={rule.member} onChange={(e) => setRules([{ type: "one", member: e.target.value }])} />
          </div>
        )}

        {rule.type === "round-robin" && (
          <ul aria-label="Members in the round robin" className="mt-4 flex flex-col gap-2.5">
            {members.map((m) => (
              <li key={m.id}>
                <Switch
                  label={m.active ? m.name : `${m.name} (no longer active)`}
                  disabled={!m.active}
                  checked={m.active && rule.members.includes(m.id)}
                  onCheckedChange={(on) => setRules([{ type: "round-robin", members: on ? [...rule.members, m.id] : rule.members.filter((id) => id !== m.id) }])}
                />
              </li>
            ))}
          </ul>
        )}

        {rule.type === "field" && (
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <label htmlFor={`${ids}-field`} className="text-muted-foreground">
                Field
              </label>
              <Select id={`${ids}-field`} className="w-[240px]" options={byField.map((f) => ({ value: f.key, label: f.label }))} value={rule.field} onChange={(e) => setRules([{ type: "field", field: e.target.value, map: {} }])} />
            </div>
            <ul className="divide-y rounded-xl border">
              {(byField.find((f) => f.key === rule.field)?.values ?? []).map((v) => (
                <li key={v.value} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span>
                    {v.value} <span className="text-muted-foreground">· {rows(v.count)}</span>
                  </span>
                  <Select
                    size="sm"
                    className="w-[200px]"
                    aria-label={`Member for ${v.value}`}
                    options={[{ value: "", label: "Fallback" }, ...memberOptions]}
                    value={rule.map[v.value] ?? ""}
                    onChange={(e) => {
                      const map = { ...rule.map };
                      if (e.target.value) map[v.value] = e.target.value;
                      else delete map[v.value];
                      setRules([{ ...rule, map }]);
                    }}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-[15px] border-t pt-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div>
              <label htmlFor={`${ids}-fallback`} className="mb-[7px] block text-[12.5px] text-muted-foreground">
                Rows no rule settles go to
              </label>
              <Select
                id={`${ids}-fallback`}
                className="w-[320px] max-w-full"
                options={[{ value: "round-robin", label: "Round robin over everyone" }, ...memberOptions.map((o) => ({ value: `member:${o.value}`, label: o.label })), { value: "none", label: "Nobody" }]}
                value={fallbackValue}
                onChange={(e) => setFallback(e.target.value)}
              />
            </div>
            {updating > 0 && (
              <Switch
                label={`Reassign the ${updating} existing ${updating === 1 ? "contact" : "contacts"} too`}
                checked={plan.reassignExisting}
                onCheckedChange={(reassignExisting) => onPlanChange({ ...plan, reassignExisting })}
                className="mt-0.5"
              />
            )}
          </div>
        </div>
      </section>

      {result.unresolved.length > 0 && (
        <section className={card} aria-labelledby={`${ids}-unmatched`}>
          <header className="flex items-start justify-between gap-3 px-5 pt-[15px] pb-3.5">
            <div>
              <h3 id={`${ids}-unmatched`} className="text-[14px] leading-5 font-semibold">
                Owner values we could not match · {rows(openRows)}
              </h3>
              <p className="mt-px text-[12.5px] text-muted-foreground">They go to the fallback. Map a value to a member to change that, once for all its rows.</p>
            </div>
            <Badge tone={open.length ? "neutral" : "success"}>{open.length ? "Fallback" : "Mapped"}</Badge>
          </header>
          <ul>
            {result.unresolved.map((u) => (
              <li key={u.value} className="flex items-center justify-between gap-4 border-t px-5 py-2.5">
                <div className="min-w-0">
                  <div className="font-medium">“{u.value}”</div>
                  <div className="text-[12.5px] text-muted-foreground">
                    {unresolvedReason(u, members)} · {rows(u.lines.length)}
                  </div>
                </div>
                <Select
                  size="sm"
                  className="w-[208px] flex-none"
                  aria-label={`Member for ${u.value}`}
                  options={[{ value: "", label: "Fallback" }, ...memberOptions]}
                  value={u.alias ?? ""}
                  onChange={(e) => setAlias(u, e.target.value)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={card} aria-labelledby={`${ids}-split`}>
        <h3 id={`${ids}-split`} className="px-5 pt-[15px] pb-3.5 text-[14px] leading-5 font-semibold">
          The split
        </h3>
        <ul>
          {result.split.map((s) => {
            const m = members.find((x) => x.id === s.member);
            return <SplitRow key={s.member} name={m?.name ?? s.member} count={s.count} fallback={s.fallback} total={result.total} />;
          })}
          {nobody > 0 && <SplitRow name="No owner" count={nobody} fallback={0} total={result.total} none />}
        </ul>
      </section>
    </div>
  );
}

function SplitRow({ name, count, fallback, total, none }: { name: string; count: number; fallback: number; total: number; none?: boolean }) {
  return (
    <li className="grid grid-cols-[24px_144px_minmax(0,1fr)_auto] items-center gap-x-3 border-t px-5 py-2.5">
      <span aria-hidden="true" className="grid size-6 place-items-center rounded-md border bg-muted/60 text-[10px] font-medium text-muted-foreground">
        {none ? "–" : initialsOf(name)}
      </span>
      <span className="truncate">{name}</span>
      {/* The bar is decoration: the counts are the text. */}
      <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
        <span className="block h-full rounded-full bg-foreground/70" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
      </span>
      <span className="-ml-[3px] min-w-[96px] text-right tabular-nums">
        <span className="font-medium">{count}</span>
        {fallback > 0 && <span className="text-muted-foreground"> · {fallback} by fallback</span>}
      </span>
    </li>
  );
}
