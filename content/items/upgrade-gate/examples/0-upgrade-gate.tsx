"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { PlanLock, UpgradeGate, type GatePlan, type GateRow } from "@/components/ui/some-uiux/upgrade-gate/upgrade-gate";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Upgrade gate";

type PlanId = "starter" | "team" | "business";
const RANK: Record<PlanId, number> = { starter: 0, team: 1, business: 2 };
const PLANS: Record<Exclude<PlanId, "starter">, GatePlan> = {
  team: { name: "Team", price: { month: 4000, year: 38400 }, seats: 3 },
  business: { name: "Business", price: { month: 9000, year: 86400 }, seats: 3 },
};

interface Gate {
  needs: Exclude<PlanId, "starter">;
  name: string;
  description: string;
  rows: GateRow[];
}

const GATES: Record<string, Gate> = {
  context: {
    needs: "team",
    name: "1M-token context",
    description: "Long-context models read whole repositories, contracts or a quarter of support tickets in one request.",
    rows: [
      { label: "Largest context window", current: "200K tokens", next: "1M tokens", highlight: true },
      { label: "Tokens each month", current: "500K", next: "5M per seat" },
      { label: "Run history", current: "7 days", next: "90 days" },
      { label: "Shared prompt library", current: false, next: true },
    ],
  },
  schedule: {
    needs: "team",
    name: "scheduled runs",
    description: "Run this agent every morning, every hour or on a cron expression, and get the result by email.",
    rows: [
      { label: "Scheduled runs", current: false, next: true, highlight: true },
      { label: "Runs at the same time", current: "2", next: "10" },
      { label: "Tokens each month", current: "500K", next: "5M per seat" },
      { label: "Spend limits per project", current: false, next: true },
    ],
  },
  audit: {
    needs: "business",
    name: "audit log export",
    description: "Stream every prompt, tool call and admin action to your own storage for review.",
    rows: [
      { label: "Audit log export", current: false, next: true, highlight: true },
      { label: "Single sign-on", current: false, next: true },
      { label: "Data retention", current: "7 days", next: "Custom" },
    ],
  },
};

const MODELS = [
  { id: "mini", name: "Atlas 3 Mini", meta: "128K context · fastest" },
  { id: "std", name: "Atlas 3", meta: "200K context · balanced" },
  { id: "long", name: "Atlas 3 Long", meta: "1M context · whole repositories", gate: "context" },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function UpgradeGateExample() {
  const [plan, setPlan] = useState<PlanId>("starter");
  const [result, setResult] = useState<"ok" | "error">("ok");
  const [role, setRole] = useState<"admin" | "member">("admin");
  const [gate, setGate] = useState<string | null>(null);
  const [lastGate, setLastGate] = useState("context");
  const [model, setModel] = useState("std");
  const [scheduled, setScheduled] = useState(false);
  const [exported, setExported] = useState(false);
  const modelsRef = useRef<HTMLDivElement>(null);

  const has = (needs: Exclude<PlanId, "starter">) => RANK[plan] >= RANK[needs];
  const openGate = (id: string) => {
    setLastGate(id);
    setGate(id);
  };
  const g = GATES[lastGate]!;
  const current = plan === "starter" ? "Starter" : PLANS[plan].name;

  return (
    <>
      <div className="mx-auto w-full max-w-xl px-1 py-6 sm:px-0">
        <section aria-labelledby="ug-agent" className="rounded-2xl border bg-card text-card-foreground">
          <header className="flex items-start justify-between gap-3 border-b px-4 py-4 sm:px-5">
            <div className="min-w-0">
              <h2 id="ug-agent" className="text-[15px] font-semibold">
                New agent
              </h2>
              <p className="mt-0.5 text-[13px] text-muted-foreground">Triage incoming support tickets and draft replies.</p>
            </div>
            <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground">{`${current} plan`}</span>
          </header>

          <div className="flex flex-col gap-5 px-4 py-4 sm:px-5">
            <div
              ref={modelsRef}
              role="radiogroup"
              aria-labelledby="ug-model"
              className="flex flex-col gap-1.5"
              onKeyDown={(e) => {
                if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
                e.preventDefault();
                const radios = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]")];
                const at = radios.indexOf(document.activeElement as HTMLButtonElement);
                const to = (at + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1) + radios.length) % radios.length;
                radios[to]?.focus();
                const m = MODELS[to]!;
                // Arrows select open models; a locked one only takes focus, Enter or Space opens its gate.
                if (!m.gate || has(GATES[m.gate]!.needs)) setModel(m.id);
              }}
            >
              <span id="ug-model" className="mb-0.5 text-[13px] font-medium">
                Model
              </span>
              {MODELS.map((m) => {
                const locked = !!m.gate && !has(GATES[m.gate]!.needs);
                const on = model === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    tabIndex={on ? 0 : -1}
                    aria-describedby={locked ? `ug-lock-${m.id}` : undefined}
                    onClick={() => (locked ? openGate(m.gate!) : setModel(m.id))}
                    className={cn(
                      "flex items-center gap-3 rounded-[10px] border px-3 py-2.5 text-left transition-colors duration-(--su-dur-fast)",
                      on ? "border-foreground/70 bg-muted/50" : "hover:bg-muted/40",
                      focusRing,
                    )}
                  >
                    <span aria-hidden="true" className={cn("grid size-4 flex-none place-items-center rounded-full border", on && "border-foreground")}>
                      {on && <span className="size-1.5 rounded-full bg-foreground" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-[13.5px] font-medium", locked && "text-muted-foreground")}>{m.name}</span>
                      <span className="block truncate text-[12.5px] text-muted-foreground">{m.meta}</span>
                    </span>
                    {locked && (
                      <span id={`ug-lock-${m.id}`}>
                        <PlanLock plan={PLANS[GATES[m.gate!]!.needs].name} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 border-t pt-4">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[13.5px] font-medium">Run on a schedule</p>
                <p className="text-[12.5px] text-muted-foreground">{scheduled ? "Weekdays at 08:00, results by email." : "Every weekday morning before the team starts."}</p>
              </div>
              <div className="flex flex-none items-center gap-2">
                {!has("team") && <PlanLock plan="Team" onClick={() => openGate("schedule")} aria-label="Scheduled runs need the Team plan. Upgrade" />}
                <Switch aria-label="Run on a schedule" checked={scheduled} disabled={!has("team")} onCheckedChange={setScheduled} />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <div className="min-w-0">
                <p className="text-[13.5px] font-medium">Audit log</p>
                <p className="text-[12.5px] text-muted-foreground">{exported ? "Export started. You'll get a link by email." : "Every prompt, tool call and admin action."}</p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => (has("business") ? setExported(true) : openGate("audit"))}
                iconRight={has("business") ? undefined : <PlanLockGlyph />}
                aria-label={has("business") ? "Export audit log" : "Export audit log, needs the Business plan"}
              >
                Export
              </Button>
            </div>
          </div>
        </section>
      </div>

      <UpgradeGate
        open={gate !== null}
        onOpenChange={(o) => !o && setGate(null)}
        feature={{ name: g.name, description: g.description }}
        current={{ name: current }}
        next={PLANS[g.needs]}
        rows={g.rows}
        canUpgrade={role === "admin"}
        compareHref="#"
        paymentNote="Charged now to the card ending 4242, less the unused days of your current plan. Change or cancel any time."
        onUpgrade={async () => {
          await wait(900);
          if (result === "error") return { ok: false, error: "Your bank declined the card ending 4242. Nothing changed; update the card in Billing and try again." };
          setPlan(g.needs);
          return { ok: true };
        }}
        onRequest={async () => {
          await wait(700);
          return result === "ok" ? { ok: true } : { ok: false, error: "Couldn't reach the server. Your note is still here." };
        }}
        onContinue={() => {
          if (lastGate === "context") setModel("long");
          if (lastGate === "schedule") setScheduled(true);
          if (lastGate === "audit") setExported(true);
        }}
      />

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Result">
            <SegmentedControl
              size="sm"
              aria-label="Upgrade result"
              value={result}
              onValueChange={(v) => setResult(v as "ok" | "error")}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "error", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Viewer">
            <SegmentedControl
              size="sm"
              aria-label="Who is looking"
              value={role}
              onValueChange={(v) => setRole(v as "admin" | "member")}
              options={[
                { value: "admin", label: "Admin" },
                { value: "member", label: "Member" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Plan">
            <Button
              size="sm"
              variant="secondary"
              disabled={plan === "starter"}
              onClick={() => {
                setPlan("starter");
                setModel("std");
                setScheduled(false);
                setExported(false);
                // This button turns off on Starter: focus goes to the selected model, which is open on every plan.
                requestAnimationFrame(() => modelsRef.current?.querySelector<HTMLButtonElement>("[role=radio][aria-checked=true]")?.focus());
              }}
            >
              Back to Starter
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

function PlanLockGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 7.5h7v6h-7zM6 7.5V5.5a2 2 0 0 1 4 0v2" />
    </svg>
  );
}
