"use client";

import { useState } from "react";
import { RegenerateMenu, type RegenerateModel, type RegenerateRequest } from "@/components/ui/some-uiux/regenerate-menu/regenerate-menu";
import { MessageBranches } from "@/components/ui/some-uiux/message-branches/message-branches";

export const title = "Regenerate Menu";
export const flush = true;

const MODELS: RegenerateModel[] = [
  { id: "swift", name: "Swift", description: "Fastest, for short answers" },
  { id: "balanced", name: "Balanced", description: "The default for most chats" },
  { id: "deep", name: "Deep", description: "Thinks longer, for hard questions" },
];

const TEXT: Record<string, string> = {
  again: "Your trial ends on November 20. To keep your dashboards, pick a plan under Settings, Billing before then. Nothing is deleted that day: you get 14 more days to decide.",
  shorter: "Your trial ends November 20. Pick a plan in Settings, Billing to keep your dashboards; you have 14 days of grace after that.",
  longer:
    "Your trial ends on November 20. Until then everything keeps working as it does today. To keep your dashboards, saved queries and alerts, pick a plan under Settings, Billing. If you do not, nothing is deleted on the day: the workspace becomes read-only for 14 days, and you can upgrade at any point in that window to pick up where you left off.",
  simpler: "Your free trial stops on November 20. Choose a plan in Settings, then Billing, to keep your work. If you wait, your work is still kept safe for 14 more days.",
  detailed:
    "Trial end: November 20. Grace period: 14 days, read-only. What carries over: dashboards, saved queries, alerts and members. Where to upgrade: Settings, Billing, Choose a plan. What happens after the grace period: the workspace is archived, and support can restore it for 30 days.",
};

interface Version {
  text: string;
  tag: string;
  model: string;
}

const tagOf = (r: RegenerateRequest) => (r.kind === "style" ? { shorter: "Shorter", longer: "Longer", simpler: "Simpler", detailed: "More detailed" }[r.style] ?? r.style : r.kind === "model" ? "" : "Retried");

export default function RegenerateMenuExample() {
  const [versions, setVersions] = useState<Version[]>([{ text: TEXT.again!, tag: "", model: "balanced" }]);
  const [at, setAt] = useState(1);
  const current = versions[at - 1]!;

  const regenerate = (r: RegenerateRequest) =>
    new Promise<void>((done) =>
      setTimeout(() => {
        const model = r.kind === "model" ? r.model : current.model;
        const text = r.kind === "style" ? (TEXT[r.style] ?? TEXT.again!) : TEXT.again!;
        setVersions((v) => [...v, { text, tag: tagOf(r), model }]);
        setAt(versions.length + 1);
        done();
      }, 1100),
    );

  const modelName = MODELS.find((m) => m.id === current.model)?.name;

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="w-full max-w-[600px] rounded-2xl border bg-card px-5 pt-5 pb-3">
        <MessageBranches
          value={at}
          onValueChange={setAt}
          branches={versions.map((v, i) => (
            <p key={i} className="text-[14.5px] leading-6 text-foreground">
              {v.text}
            </p>
          ))}
          extra={
            <>
              <RegenerateMenu onRegenerate={regenerate} models={MODELS} model={current.model} />
              <span className="ml-1 self-center text-[12px] text-muted-foreground">{[current.tag, modelName].filter(Boolean).join(" · ")}</span>
            </>
          }
        />
      </div>
    </div>
  );
}
