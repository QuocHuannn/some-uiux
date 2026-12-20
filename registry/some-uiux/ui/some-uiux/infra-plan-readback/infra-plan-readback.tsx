"use client";
/** @registry name="infra-plan-readback" type="ui" title="Infra Plan Readback" description="Reads a Terraform or OpenTofu JSON plan back before apply: one sentence for the consequence, create, update, replace and destroy counts, then every destroy and replacement with data stores first, the attribute that forces each replacement (sensitive values hidden), destroy-before-create gaps and force_destroy or skip_final_snapshot notes. Apply stays locked until each data-holding loss is acknowledged and, in production, the workspace is typed. Actions the reader does not recognise are listed and locked, never read as no change." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/infra-plan-readback/infra-plan-readback.tsx @51b9077. */

/**
 * InfraPlanReadback: the card between `terraform plan` and `terraform apply`. It works from the JSON you already have
 * (`terraform show -json <planfile>`, or OpenTofu's identical output) and says what the apply does in one sentence, then
 * lists the destroys and replacements, data stores first, each with why it happens. Anything that holds data needs its
 * own tick; in production (read from the workspace name or var.environment, or forced with `production`) the workspace
 * name must be typed too. Creates and updates fold into one list underneath.
 *
 * Changes from the source: the kit card, checkboxes, buttons and field; no "how hard to get back" meter (a guess shown as
 * a number); changes the reader does not recognise are shown and locked instead of dropped; `forget` (removed from state,
 * still running) is its own line; Apply stays focusable while locked and pressing it says why and moves focus to the first
 * open tick or the workspace field; a new plan clears every tick with a notice, since the yes was for a different plan;
 * one polite live region per card (opt out with `announce`).
 */

import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { fieldClass } from "../field-class";
import { isLoss, isProductionName, readPlan, type PlanAction, type PlanChange } from "./plan-read";

export { actionOf, isLoss, isProductionName, readPlan, STATEFUL_TYPES, typeFromAddress, type PlanAction, type PlanChange, type PlanForcedBy, type PlanReadback } from "./plan-read";

/** Every visible and spoken string. `{workspace}`, `{count}`, `{data}`, `{gap}`, `{unknown}`, `{name}`, `{value}`, `{address}`, `{hidden}`, `{list}` are filled in. */
export const INFRA_PLAN_MESSAGES = {
  title: "Plan for {workspace}",
  titleNoWorkspace: "Plan",
  production: "Production",
  lossData: "Destroys or replaces {count}, and {data} of them hold data.",
  lossPlain: "Destroys or replaces {count}. None is on the data-store list, but check each one.",
  unknownOnly: "Has {unknown} this reader does not recognise. Check them before applying.",
  safe: "Nothing is destroyed or replaced.",
  nothing: "No changes. The infrastructure already matches the configuration.",
  notApplyable: "This plan errored or cannot be applied. Fix it and plan again.",
  envMismatch: "The workspace is {workspace}, but var.{name} is \"{value}\". Make sure this is the environment you mean.",
  replanned: "The plan changed, so your ticks were cleared. Check it again.",
  actions: { create: "Create", update: "Update", replace: "Replace", destroy: "Destroy", forget: "Forget", unknown: "Unknown" } as Record<PlanAction, string>,
  chipData: "{data} hold data",
  chipGap: "{gap} rebuilt with a gap",
  chipUnknown: "{unknown} not recognised",
  imported: "{count} imported",
  movedLine: "{count} moved",
  forgotten: "{count} dropped from state (left running)",
  lossHeading: "Destroyed or replaced",
  restHeading: "Created, updated or forgotten",
  holdsData: "Holds data",
  deposed: "Older copy",
  forces: "forces replacement",
  sensitive: "(sensitive)",
  knownAfter: "(known after apply)",
  destroyFirst: "The old one is destroyed before the new one exists.",
  createFirst: "The new one is created first (create_before_destroy).",
  unknownRow: "This reader does not know the action {list}. Treat it as a loss until you have checked.",
  movedFrom: "Moved from {address}",
  ack: "I know what is stored in it is lost",
  ackUnknown: "I have checked what this change does",
  ackAll: "I have checked the {count} destroyed or replaced",
  typeLabel: "Type {workspace} to apply in production",
  typeOther: "That is not {workspace}.",
  showMore: "Show {hidden} more",
  showLess: "Show fewer",
  cancel: "Cancel",
  apply: "Apply",
  applyLoss: "Apply and destroy {count}",
  pending: "Applying…",
  lockedAck: "Tick each destroyed resource first.",
  lockedType: "Type the workspace name first.",
  lockedPlan: "This plan cannot be applied.",
  ready: "Ready to apply.",
};
export type InfraPlanMessages = typeof INFRA_PLAN_MESSAGES;

type Tone = "danger" | "warning" | "safe" | "neutral";
const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));
const n = (count: number, one: string, many: string) => `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;

const INK: Record<Tone, string> = {
  danger: "text-red-700 dark:text-red-300",
  warning: "text-amber-800 dark:text-amber-200",
  safe: "text-emerald-700 dark:text-emerald-400",
  neutral: "text-foreground",
};
const CHIP: Record<Exclude<Tone, "neutral">, string> = {
  danger: "bg-red-500/10 text-red-700 shadow-[inset_0_0_0_1px_rgb(239_68_68/0.22)] dark:bg-red-400/12 dark:text-red-300",
  warning: "bg-amber-500/10 text-amber-800 shadow-[inset_0_0_0_1px_rgb(217_119_6/0.25)] dark:bg-amber-400/12 dark:text-amber-200",
  safe: "bg-emerald-500/10 text-emerald-700 shadow-[inset_0_0_0_1px_rgb(16_185_129/0.25)] dark:bg-emerald-400/12 dark:text-emerald-300",
};
const ACTION_INK: Record<PlanAction, string> = {
  create: "text-emerald-700 dark:text-emerald-400",
  update: "text-amber-800 dark:text-amber-200",
  replace: INK.danger,
  destroy: INK.danger,
  forget: "text-muted-foreground",
  unknown: INK.warning,
};
const SIGN: Record<PlanAction, string> = { create: "+", update: "~", replace: "±", destroy: "−", forget: "·", unknown: "?" };

function Glyph({ tone }: { tone: Tone }) {
  const cls = cn("mt-0.5 size-4 flex-none", tone === "neutral" ? "text-muted-foreground" : INK[tone]);
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cls}>
      {tone === "safe" ? (
        <>
          <circle cx="8" cy="8" r="6.25" />
          <path d="M5.4 8.2l1.8 1.8 3.4-3.7" />
        </>
      ) : tone === "danger" ? (
        <>
          <path d="M5.2 1.9h5.6l3.3 3.3v5.6l-3.3 3.3H5.2L1.9 10.8V5.2z" />
          <path d="M8 5.3v3.2M8 10.5v.05" />
        </>
      ) : tone === "warning" ? (
        <>
          <path d="M8 2.2l6 10.6H2z" />
          <path d="M8 6.6v2.6M8 11v.05" />
        </>
      ) : (
        <>
          <circle cx="8" cy="8" r="6.25" />
          <path d="M8 7.25v3.5M8 5.2v.05" />
        </>
      )}
    </svg>
  );
}

function Chip({ tone, children }: { tone: Exclude<Tone, "neutral">; children: ReactNode }) {
  return <span className={cn("inline-flex max-w-full items-center rounded-[6px] px-1.5 py-0.5 text-[11.5px] font-medium [overflow-wrap:anywhere]", CHIP[tone])}>{children}</span>;
}

const StackIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 size-4 flex-none text-muted-foreground">
    <path d="M8 1.75 14.25 5 8 8.25 1.75 5z" />
    <path d="M1.75 8 8 11.25 14.25 8M1.75 11 8 14.25 14.25 11" />
  </svg>
);
const DataIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className="size-3 flex-none">
    <ellipse cx="8" cy="3.75" rx="5.25" ry="2" />
    <path d="M2.75 3.75v8.5c0 1.1 2.35 2 5.25 2s5.25-.9 5.25-2v-8.5M2.75 8c0 1.1 2.35 2 5.25 2s5.25-.9 5.25-2" />
  </svg>
);

/** A titled list showing `max` rows that expands with one toggle (it never unmounts, so focus stays on it). */
function Section({ heading, rows, max, moreLabel, lessLabel, open: openProp, onOpenChange }: { heading: string; rows: ReactNode[]; max: number; moreLabel: string; lessLabel: string; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  const [openInner, setOpenInner] = useState(false);
  const open = openProp ?? openInner;
  const setOpen = onOpenChange ?? setOpenInner;
  const id = useId();
  if (!rows.length) return null;
  const folds = rows.length > max + 1;
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5">
      <h4 id={id} className="text-[12px] font-medium text-muted-foreground">
        {heading} <span className="tabular-nums">({rows.length.toLocaleString("en-US")})</span>
      </h4>
      <ul aria-labelledby={id} className="divide-y divide-border overflow-hidden rounded-[10px] border border-border text-[12.5px]">
        {open || !folds ? rows : rows.slice(0, max)}
      </ul>
      {folds && (
        <Button variant="quiet" size="sm" aria-expanded={open} onClick={() => setOpen(!open)} className="justify-self-start">
          {open ? lessLabel : fill(moreLabel, { hidden: (rows.length - max).toLocaleString("en-US") })}
        </Button>
      )}
    </div>
  );
}

export interface InfraPlanReadbackProps {
  /** `terraform show -json <planfile>` output, as text or parsed. */
  plan: unknown;
  /** Workspace or environment name (`terraform workspace show`). */
  workspace?: string;
  /** Force production handling on or off. Default: read from the workspace name and var.environment. */
  production?: boolean;
  /** More resource types that hold data. */
  statefulTypes?: readonly string[];
  /** Your own data-store test; replaces the built-in list. */
  isStateful?: (type: string) => boolean;
  /** Runs the apply. A promise shows Applying… and ignores repeat presses. */
  onApply?: () => unknown;
  /** Shows Cancel. */
  onCancel?: () => void;
  /** Rows per list before Show more. Default 6. */
  maxRows?: number;
  /** Speak status changes through a polite live region. Default true; turn off when many cards share a page. */
  announce?: boolean;
  messages?: Partial<Omit<InfraPlanMessages, "actions">> & { actions?: Partial<InfraPlanMessages["actions"]> };
  className?: string;
}

export function InfraPlanReadback({ plan, workspace, production, statefulTypes, isStateful, onApply, onCancel, maxRows = 6, announce = true, messages, className }: InfraPlanReadbackProps) {
  const t = { ...INFRA_PLAN_MESSAGES, ...messages, actions: { ...INFRA_PLAN_MESSAGES.actions, ...messages?.actions } };
  const extraTypes = (statefulTypes ?? []).join(",");
  const read = useMemo(() => readPlan(plan, { statefulTypes: extraTypes ? extraTypes.split(",") : [], isStateful }), [plan, extraTypes, isStateful]);
  const keyOf = (c: PlanChange) => (c.deposed ? `${c.address}#${c.deposed}` : c.address);
  // The workspace and production flag are part of the question too: a yes for staging is not a yes for production.
  const signature = `${workspace ?? ""}|${production ?? ""}|${read.environmentVar?.value ?? ""}|${read.ok}|${read.error ?? ""}|${read.changes.map((c) => `${c.action}:${keyOf(c)}:${c.stateful}`).join("|")}`;
  const [acked, setAcked] = useState<ReadonlySet<string>>(() => new Set());
  const [typed, setTyped] = useState("");
  const [seen, setSeen] = useState(signature);
  const [replanned, setReplanned] = useState(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const [lossesOpen, setLossesOpen] = useState(false);
  const busy = useRef(false);
  const body = useRef<HTMLDivElement>(null);
  const typeRef = useRef<HTMLInputElement>(null);
  const id = useId();

  // A different plan is a different question: earlier ticks and the typed name do not carry over.
  if (signature !== seen) {
    setSeen(signature);
    if (acked.size || typed) setReplanned(true);
    setAcked(new Set());
    setTyped("");
  }

  const envVar = read.environmentVar;
  const prod = production ?? (isProductionName(workspace ?? "") || (envVar ? isProductionName(envVar.value) : false));
  const mismatch = !!envVar && !!workspace && isProductionName(envVar.value) !== isProductionName(workspace);
  const losses = read.changes.filter(isLoss);
  const rest = read.changes.filter((c) => !isLoss(c));
  const needAck = losses.filter((c) => c.stateful || c.action === "unknown");
  const ackKeys = needAck.length ? needAck.map(keyOf) : losses.length ? ["*all*"] : [];
  const allAcked = ackKeys.every((k) => acked.has(k));
  const data = losses.filter((c) => c.stateful).length;
  const unknown = read.counts.unknown;
  const gap = losses.filter((c) => c.stateful && c.action === "replace" && c.order !== "create-first").length;
  const target = workspace || (prod && envVar ? envVar.value : "");
  const needsTyping = prod && losses.length > 0 && !!target;
  const typedOk = !needsTyping || typed.trim() === target;
  const ready = read.ok && !read.notApplyable && allAcked && typedOk;
  const destroying = losses.length - unknown;
  const values = { workspace: target, count: n(destroying, "resource", "resources"), data: data.toLocaleString("en-US"), gap: gap.toLocaleString("en-US"), unknown: n(unknown, "change", "changes"), name: envVar?.name ?? "", value: envVar?.value ?? "" };

  const tone: Tone = !read.ok || read.notApplyable || data > 0 ? "danger" : losses.length || mismatch ? "warning" : read.changes.length ? "safe" : "neutral";
  const verdict = !read.ok
    ? read.error
    : destroying > 0
      ? fill(data ? t.lossData : t.lossPlain, values) + (unknown ? ` ${fill(t.unknownOnly, values)}` : "")
      : unknown
        ? fill(t.unknownOnly, values)
        : read.changes.length
          ? t.safe
          : t.nothing;

  const toggle = (key: string, on: boolean) => {
    setReplanned(false);
    const next = new Set(acked);
    if (on) next.add(key);
    else next.delete(key);
    setAcked(next);
    const nowReady = read.ok && !read.notApplyable && ackKeys.every((k) => next.has(k)) && typedOk;
    if (nowReady !== ready) setStatus(nowReady ? t.ready : "");
  };

  const apply = async () => {
    if (!ready) {
      if (!read.ok || read.notApplyable) return setStatus(t.lockedPlan);
      if (!allAcked) {
        setStatus(t.lockedAck);
        // The first open tick may sit below the fold: unfold the list first so there is something to move focus to.
        const first = losses.findIndex((c) => (c.stateful || c.action === "unknown") && !acked.has(keyOf(c)));
        if (first >= maxRows && !lossesOpen) flushSync(() => setLossesOpen(true));
        body.current?.querySelector<HTMLInputElement>("input[data-ack]:not(:checked)")?.focus();
        return;
      }
      setStatus(t.lockedType);
      typeRef.current?.focus();
      return;
    }
    if (busy.current || !onApply) return;
    busy.current = true;
    setPending(true);
    try {
      await onApply();
    } catch {
      // The caller reports apply failures; the button becomes usable again.
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  const extras = [read.counts.import ? fill(t.imported, { count: read.counts.import }) : "", read.counts.moved ? fill(t.movedLine, { count: read.counts.moved }) : "", read.counts.forget ? fill(t.forgotten, { count: read.counts.forget }) : ""].filter(Boolean);

  return (
    <section
      data-slot="infra-plan-readback"
      data-state={pending ? "pending" : ready ? "ready" : "locked"}
      aria-labelledby={`${id}-title`}
      className={cn("w-full max-w-xl min-w-0 overflow-hidden rounded-xl border border-border bg-card text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}
    >
      <MotionStyle />
      <header className={cn("flex items-start gap-2.5 border-b border-border px-4 py-3", prod && "bg-[repeating-linear-gradient(135deg,rgb(239_68_68/0.07)_0_8px,transparent_8px_16px)]")}>
        <StackIcon />
        <h3 id={`${id}-title`} className="min-w-0 flex-1 leading-snug font-medium [overflow-wrap:anywhere]">
          {workspace ? fill(t.title, { workspace }) : t.titleNoWorkspace}
        </h3>
        {prod && <span className="inline-flex flex-none items-center rounded-[6px] bg-red-600 px-1.5 py-0.5 text-[11.5px] font-semibold text-white dark:bg-red-400 dark:text-red-950">{t.production}</span>}
      </header>

      <div ref={body} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5 px-4 py-3.5">
        <div className="flex items-start gap-2.5" role={!read.ok ? "alert" : undefined}>
          <Glyph tone={tone} />
          <div className="grid min-w-0 gap-2">
            <p className={cn("text-[14px] leading-snug font-semibold text-balance", INK[tone])}>{verdict}</p>
            {(data > 0 || gap > 0 || unknown > 0) && (
              <div className="flex flex-wrap gap-1.5">
                {data > 0 && <Chip tone="danger">{fill(t.chipData, values)}</Chip>}
                {gap > 0 && <Chip tone="danger">{fill(t.chipGap, values)}</Chip>}
                {unknown > 0 && <Chip tone="warning">{fill(t.chipUnknown, values)}</Chip>}
              </div>
            )}
          </div>
        </div>
        {read.ok && read.notApplyable && (
          <p role="alert" className={cn("rounded-[9px] bg-red-500/[0.07] px-3 py-2 text-[12.5px] leading-snug dark:bg-red-400/[0.08]", INK.danger)}>
            {t.notApplyable}
          </p>
        )}
        {mismatch && <p className={cn("rounded-[9px] bg-amber-500/[0.08] px-3 py-2 text-[12.5px] leading-snug dark:bg-amber-400/[0.08]", INK.warning)}>{fill(t.envMismatch, { ...values, workspace: workspace ?? "" })}</p>}
        {replanned && (
          <p role="alert" className={cn("rounded-[9px] bg-amber-500/[0.08] px-3 py-2 text-[12.5px] leading-snug dark:bg-amber-400/[0.08]", INK.warning)}>
            {t.replanned}
          </p>
        )}

        {read.ok && (
          <div className="grid gap-1.5">
            <dl className="grid grid-cols-2 gap-1.5 min-[420px]:grid-cols-4">
              {(["create", "update", "replace", "destroy"] as const).map((a) => {
                const count = read.counts[a];
                const hot = count > 0 && (a === "replace" || a === "destroy");
                return (
                  <div key={a} className={cn("flex flex-col-reverse rounded-[9px] px-2.5 py-1.5", hot ? "bg-red-500/[0.07] shadow-[inset_0_0_0_1px_rgb(239_68_68/0.2)] dark:bg-red-400/[0.08]" : "bg-[color-mix(in_srgb,var(--muted)_55%,transparent)]")}>
                    <dt className="truncate text-[11.5px] text-muted-foreground">{t.actions[a]}</dt>
                    <dd className={cn("text-[17px] leading-tight font-semibold tabular-nums", count ? ACTION_INK[a] : "text-muted-foreground")}>{count.toLocaleString("en-US")}</dd>
                  </div>
                );
              })}
            </dl>
            {extras.length > 0 && <p className="text-[12px] text-muted-foreground">{extras.join(" · ")}</p>}
          </div>
        )}

        <Section
          heading={t.lossHeading}
          max={maxRows}
          moreLabel={t.showMore}
          lessLabel={t.showLess}
          open={lossesOpen}
          onOpenChange={setLossesOpen}
          rows={losses.map((c, i) => {
            const key = keyOf(c);
            const asks = c.stateful || c.action === "unknown";
            return (
              <li key={`${i}:${key}`} className={cn("grid min-w-0 gap-1 px-3 py-2", c.stateful && "bg-red-500/[0.04] dark:bg-red-400/[0.05]")}>
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <span className={cn("font-mono text-[12px] font-semibold", ACTION_INK[c.action])} aria-hidden="true">
                    {SIGN[c.action]}
                  </span>
                  <span className={cn("text-[12px] font-medium", ACTION_INK[c.action])}>{t.actions[c.action]}</span>
                  <code className="min-w-0 font-mono text-[12px] [overflow-wrap:anywhere]">{c.address}</code>
                  {c.stateful && (
                    <Chip tone="danger">
                      <DataIcon />
                      <span className="ml-1">{t.holdsData}</span>
                    </Chip>
                  )}
                  {c.deposed && <span className="rounded-[6px] bg-muted px-1.5 py-0.5 text-[11.5px] text-muted-foreground">{t.deposed}</span>}
                </div>
                {c.forcedBy.map((f, j) => (
                  <p key={j} className="text-[12px] leading-snug [overflow-wrap:anywhere]">
                    <code className="font-mono">{f.path}</code>
                    <span className="font-mono text-muted-foreground"> {f.sensitive ? t.sensitive : `${f.before ?? "null"} → ${f.after ?? t.knownAfter}`}</span>
                    <span className={cn("font-medium", INK.danger)}> {t.forces}</span>
                  </p>
                ))}
                {c.action === "unknown" && <p className={cn("text-[12px] leading-snug", INK.warning)}>{fill(t.unknownRow, { list: JSON.stringify(c.rawActions ?? []) })}</p>}
                {c.reason && <p className="text-[12px] leading-snug text-muted-foreground">{c.reason}</p>}
                {c.movedFrom && <p className="text-[12px] leading-snug text-muted-foreground">{fill(t.movedFrom, { address: c.movedFrom })}</p>}
                {c.action === "replace" && c.stateful && <p className="text-[12px] leading-snug text-muted-foreground">{c.order === "create-first" ? t.createFirst : t.destroyFirst}</p>}
                {c.notes.map((note) => (
                  <p key={note} className={cn("text-[12px] leading-snug", INK.warning)}>
                    {note}
                  </p>
                ))}
                {asks && (
                  <Checkbox size="sm" data-ack="" checked={acked.has(key)} onChange={(e) => toggle(key, e.target.checked)} label={c.action === "unknown" ? t.ackUnknown : t.ack} className="pt-1" />
                )}
              </li>
            );
          })}
        />
        {losses.length > 0 && !needAck.length && <Checkbox size="sm" data-ack="" checked={acked.has("*all*")} onChange={(e) => toggle("*all*", e.target.checked)} label={fill(t.ackAll, values)} />}

        <Section
          heading={t.restHeading}
          max={maxRows}
          moreLabel={t.showMore}
          lessLabel={t.showLess}
          rows={rest.map((c, i) => (
            <li key={`${i}:${keyOf(c)}`} className="flex min-w-0 items-baseline gap-2 px-3 py-1.5">
              <span className={cn("w-3 flex-none font-mono text-[12px] font-semibold", ACTION_INK[c.action])} aria-hidden="true">
                {SIGN[c.action]}
              </span>
              <span className="sr-only">{t.actions[c.action]}</span>
              <code className="min-w-0 flex-1 font-mono text-[12px] [overflow-wrap:anywhere]">{c.address}</code>
            </li>
          ))}
        />

        {needsTyping && (
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-type`} className="text-[13px] font-medium [overflow-wrap:anywhere]">
              {fill(t.typeLabel, values)}
            </label>
            <input
              ref={typeRef}
              id={`${id}-type`}
              value={typed}
              onChange={(e) => {
                const next = e.target.value;
                setTyped(next);
                setReplanned(false);
                const ok = next.trim() === target && allAcked && read.ok && !read.notApplyable;
                if (ok !== ready) setStatus(ok ? t.ready : "");
              }}
              onKeyDown={(e) => e.key === "Enter" && void apply()}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder={target}
              aria-invalid={typed.trim() && !target.startsWith(typed.trim()) ? true : undefined}
              aria-describedby={typed.trim() && !target.startsWith(typed.trim()) ? `${id}-other` : undefined}
              className={cn(fieldClass, "h-8 px-3 font-mono placeholder:text-muted-foreground/60 pointer-coarse:h-10")}
            />
            {typed.trim() && !target.startsWith(typed.trim()) && (
              <p id={`${id}-other`} className="text-[12px] text-red-600 dark:text-red-400">
                {fill(t.typeOther, values)}
              </p>
            )}
          </div>
        )}
      </div>

      <span role="status" className="sr-only">
        {announce ? status : ""}
      </span>
      {(onApply || onCancel) && (
        <footer className="flex flex-wrap justify-end gap-2 border-t border-border bg-[color-mix(in_srgb,var(--muted)_35%,transparent)] px-4 py-3">
          {onCancel && (
            <Button variant="secondary" disabled={pending} onClick={onCancel}>
              {t.cancel}
            </Button>
          )}
          {onApply && (
            <Button variant={losses.length ? "destructive" : "primary"} loading={pending} aria-disabled={!ready || undefined} aria-describedby={`${id}-title`} onClick={() => void apply()} className={cn(!ready && "opacity-55")}>
              {pending ? t.pending : destroying > 0 ? fill(t.applyLoss, { count: destroying.toLocaleString("en-US") }) : t.apply}
            </Button>
          )}
        </footer>
      )}
    </section>
  );
}
