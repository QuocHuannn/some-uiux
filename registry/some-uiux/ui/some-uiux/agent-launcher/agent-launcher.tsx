"use client";
/** @registry name="agent-launcher" type="ui" title="Agent launcher" description="A launcher for one agent: a dark glass composer centred over a picture, with profile and model menus and skill chips that put their command in the box." */

import { useRef, useState, type ReactNode } from "react";
import { ComposerSkills, ChatComposer, type ComposerAgent, type ComposerMessage, type ComposerModel, type ComposerSkill } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { cn, NONE, orSample } from "@/lib/some-uiux/utils";

export interface LauncherIdentity {
  name: string;
  role?: string;
  /** Image URL for the avatar. */
  avatar?: string;
  /** Your own avatar element, instead of `avatar`. */
  avatarNode?: ReactNode;
}

export interface AgentLauncherProps {
  /** The picture behind the card. Fills the block. */
  background?: ReactNode;
  /** Where the attach and dictation buttons sit: bare icons above the card, or in the composer's toolbar. Default "above". */
  controls?: "above" | "toolbar";
  /** The card runs off the right edge, its actions padded back inside, and the group starts about 30% in. Ignored under 480px. */
  bleed?: boolean;
  identity?: LauncherIdentity;
  agents?: ComposerAgent[];
  defaultAgent?: string;
  models?: ComposerModel[];
  defaultModel?: string;
  /** Shown in brackets after the model name. Default "High". */
  effort?: string;
  skills?: ComposerSkill[];
  placeholder?: string;
  onSubmit?: (message: ComposerMessage & { agent: string }) => void;
  onAttach?: () => void;
  onDictate?: (listening: boolean) => void;
  /** A layer along the card's bottom edge, under the toolbar (VoiceDots for what the agent is doing, say). Adds no height. */
  edge?: ReactNode;
  /** The text in the box, controlled. Left out, the launcher keeps it and clears it on send. */
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

const DEFAULT_AGENTS: ComposerAgent[] = [
  { id: "sre", name: "SRE", detail: "Incidents and alerts" },
  { id: "release", name: "Release", detail: "Deploys and rollbacks" },
  { id: "support", name: "Support", detail: "Tickets and customers" },
];
const DEFAULT_MODELS: ComposerModel[] = [
  { id: "deep", name: "Deep", detail: "Slowest, most thorough" },
  { id: "balanced", name: "Balanced", detail: "Good for most work" },
  { id: "quick", name: "Quick", detail: "Fast answers" },
];
const DEFAULT_SKILLS: ComposerSkill[] = [
  { id: "triage", description: "Sort what is firing by impact" },
  { id: "rollback", description: "Roll the last deploy back" },
  { id: "runbook", description: "Open the runbook for this alert" },
  { id: "trace", description: "Follow a request across services" },
  { id: "check-slo", description: "Compare the last hour with the SLO" },
  { id: "freeze-deploys", description: "Pause every deploy" },
  { id: "explain-alert", description: "Say why an alert fired" },
  { id: "notify-owner", description: "Page whoever owns the service" },
];

const WASH = "bg-[radial-gradient(120%_90%_at_20%_10%,color-mix(in_srgb,var(--accent,#6366f1)_55%,black),transparent_70%),linear-gradient(160deg,#0b0f1a,#1b2236)]";

const ICON = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-3.5" } as const;
const iconBtn = "grid size-7 place-items-center rounded-lg text-white/70 outline-none transition-[background-color,color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-ring/70";

export function AgentLauncher(props: AgentLauncherProps) {
  // The sample assistant, agents, models and skills show when none of them is given.
  const data = orSample(props, { identity: { name: "Assistant", role: "On-call agent" }, agents: DEFAULT_AGENTS, models: DEFAULT_MODELS, skills: DEFAULT_SKILLS });
  const sample = data !== props;
  const {
    background,
    controls = "above",
    bleed = false,
    identity = { name: "Assistant" },
    agents = NONE,
    defaultAgent,
    models = NONE,
    defaultModel,
    effort = sample ? "High" : undefined,
    skills = NONE,
    placeholder,
    onSubmit,
    onAttach,
    onDictate,
    edge,
    value: valueProp,
    onValueChange,
    className,
  } = data;
  const root = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState("");
  const value = valueProp ?? own;
  const setValue = (v: string) => {
    if (valueProp === undefined) setOwn(v);
    onValueChange?.(v);
  };
  // Nothing picked yet, or a pick that is gone, means the default one: the lists can come after mount.
  const [pickedAgent, setAgent] = useState(defaultAgent);
  const agent = (agents.find((a) => a.id === pickedAgent) ?? agents[0])?.id ?? "";
  const [pickedModel, setModel] = useState(defaultModel);
  const model = (models.find((m) => m.id === pickedModel) ?? models[0])?.id ?? "";
  const [listening, setListening] = useState(false);
  const toolbar = controls === "toolbar";

  const pick = (id: string) => {
    // A command already typed is replaced, not stacked.
    setValue(`/${id} ${value.replace(/^\/[\w-]+\s*/, "")}`.replace(/\s+$/, " "));
    requestAnimationFrame(() => {
      const t = root.current?.querySelector("textarea");
      if (t) {
        t.focus();
        t.setSelectionRange(t.value.length, t.value.length);
      }
    });
  };

  const toggleDictation = () => {
    setListening((l) => {
      onDictate?.(!l);
      return !l;
    });
  };

  return (
    <div ref={root} style={{ "--su-launcher-gap": "1.25rem" } as React.CSSProperties} className={cn("dark @container relative isolate flex min-h-[640px] w-full flex-col overflow-hidden rounded-2xl bg-black text-white", className)}>
      <div aria-hidden className={cn("pointer-events-none absolute inset-0", !background && WASH)}>
        {background}
      </div>
      {background && <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top_right,rgb(0_0_0/0.55),transparent_60%)]" />}
      <div className={cn("relative flex flex-1 flex-col justify-center px-4 py-12 @min-[480px]:px-[clamp(24px,8cqw,96px)]", bleed ? "items-end @max-[479px]:items-center @min-[480px]:pl-[30%] @min-[480px]:pr-0" : "items-center")}>
        <div className={cn("flex w-full flex-col gap-(--su-launcher-gap)", bleed ? "max-w-none @max-[479px]:max-w-[560px]" : "max-w-[560px]")}>
          {!toolbar && (
            <div className="flex items-center gap-1 pl-4 text-white">
              <button type="button" aria-label="Add files and more" onClick={onAttach} className={iconBtn}>
                <svg {...ICON}><path d="M8 3v10M3 8h10" /></svg>
              </button>
              <button type="button" aria-label="Dictate" aria-pressed={listening} onClick={toggleDictation} className={cn(iconBtn, listening && "bg-white/15 text-white")}>
                <svg {...ICON}><rect x="5.75" y="1.75" width="4.5" height="8" rx="2.25" /><path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.25" /></svg>
              </button>
            </div>
          )}
          <div className={cn("w-full rounded-2xl bg-black/55 shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_24px_60px_-24px_rgb(0_0_0/0.8)] backdrop-blur-2xl", edge !== undefined && "relative isolate", bleed && "@min-[480px]:rounded-r-none @min-[480px]:[&_[role=toolbar]]:pr-4")}>
            {edge !== undefined && (
              <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 overflow-hidden rounded-b-2xl">
                {edge}
              </div>
            )}
            <ChatComposer
              frame={false}
              size="lg"
              className="max-w-none bg-transparent text-white"
              header={{ name: identity.name, role: identity.role, avatar: identity.avatar, avatarNode: identity.avatarNode }}
              placeholder={placeholder ?? (sample ? `Ask ${identity.name} about any incident..` : `Ask ${identity.name}`)}
              value={value}
              onValueChange={setValue}
              agents={agents}
              agent={agent}
              onAgentChange={setAgent}
              models={models}
              model={model}
              onModelChange={setModel}
              effort={effort}
              attachMenu={toolbar}
              modeMenu={false}
              dictation={toolbar ? { listening, onToggle: toggleDictation } : undefined}
              footer={false}
              onAttach={onAttach ? () => onAttach() : undefined}
              onSubmit={(m) => {
                onSubmit?.({ ...m, agent });
              }}
            />
          </div>
          {skills.length > 0 && <ComposerSkills
            skills={skills}
            onPick={pick}
            className={cn("gap-(--su-launcher-gap) pr-4 pl-4 text-white @max-[419px]:pr-2 [&_p]:text-white/70 [&_button]:bg-white/10 [&_button]:text-white/90 [&_button:hover]:bg-white/16")}
          />}
        </div>
      </div>
    </div>
  );
}

export default AgentLauncher;
