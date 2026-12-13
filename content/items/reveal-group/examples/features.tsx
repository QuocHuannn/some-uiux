import { Activity, Gauge, KeyRound, ListChecks, ShieldCheck, Workflow } from "lucide-react";

/** Six product features for the demos. */
export const FEATURES = [
  { icon: <Workflow />, title: "Run graphs", body: "Every step of a run as a graph you can replay." },
  { icon: <Activity />, title: "Live traces", body: "Tokens, tool calls and latency as they happen." },
  { icon: <ListChecks />, title: "Evals", body: "Score changes against a fixed set before you ship." },
  { icon: <ShieldCheck />, title: "Guardrails", body: "Block or flag outputs that break your rules." },
  { icon: <KeyRound />, title: "Scoped keys", body: "Each agent gets only the tools it needs." },
  { icon: <Gauge />, title: "Budgets", body: "Hard caps per run, per day and per team." },
];

export function FeatureCard({ icon, title, body }: (typeof FEATURES)[number]) {
  return (
    <div className="h-full rounded-xl border border-border bg-card p-4">
      <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-muted text-foreground [&_svg]:size-4">
        {icon}
      </span>
      <h4 className="mt-3 text-[14px] font-medium">{title}</h4>
      <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{body}</p>
    </div>
  );
}
