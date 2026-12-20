/* A walkthrough drawn in HTML: one scene per step, moved by the stage's --su-step-progress (0 to 1 through the step). */

import type { CSSProperties, ReactNode } from "react";
import { Check, Inbox, Mail, Send, Users, Workflow } from "lucide-react";

export const SETUP_STEPS = [
  { start: 0, title: "Connect the address", description: "Point help@ at the shared inbox and confirm it in one click." },
  { start: 3.5, title: "Invite the team", description: "Everyone on the rota gets the same queue and sees who is on what." },
  { start: 7, title: "Route by topic", description: "A rule sends refund questions straight to billing." },
  { start: 10.5, title: "Answer together", description: "Draft, hand over and send without forwarding a thing." },
];
export const SETUP_LENGTH = 14;

// p is the step progress; a value that ramps 0→1 between `from` and `to` of it.
const ramp = (from: number, to: number) => `clamp(0, (var(--su-step-progress) - ${from}) / ${to - from}, 1)`;

function Window({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="absolute inset-[6%] flex flex-col overflow-hidden rounded-lg border border-border bg-background shadow-sm">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-[11px] font-medium text-muted-foreground [&_svg]:size-3.5">
        {icon}
        {title}
      </div>
      <div className="relative flex-1 p-[5%]">{children}</div>
    </div>
  );
}

const style = (s: Record<string, string>) => s as CSSProperties;

export function SetupScene(index: number) {
  if (index === 0)
    return (
      <Window icon={<Mail />} title="Inbox settings">
        <p className="text-[11px] text-muted-foreground">Forward from</p>
        <div className="mt-1.5 flex items-center justify-between rounded-md border border-border bg-card px-2.5 py-2 text-[12px]">
          <span className="truncate font-mono">help@harbourline.example</span>
          <span className="grid size-4 place-items-center rounded-full bg-emerald-600 text-white [&_svg]:size-2.5" style={style({ opacity: ramp(0.7, 0.85), scale: `calc(0.6 + 0.4 * ${ramp(0.7, 0.85)})` })}>
            <Check strokeWidth={3} />
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full origin-left rounded-full bg-primary" style={style({ scale: `${ramp(0.1, 0.7)} 1` })} />
        </div>
        <p className="mt-1.5 text-[10.5px] text-muted-foreground">Checking the forward…</p>
      </Window>
    );
  if (index === 1)
    return (
      <Window icon={<Users />} title="Team">
        <div className="grid gap-2">
          {["Ama Owusu", "Diego Ruiz", "Lin Wei"].map((n, i) => (
            <div key={n} className="flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5" style={style({ opacity: ramp(i * 0.25, i * 0.25 + 0.15), translate: `0 calc(6px * (1 - ${ramp(i * 0.25, i * 0.25 + 0.15)}))` })}>
              <span className="grid size-5 place-items-center rounded-full bg-muted text-[9px] font-semibold">{n.split(" ").map((w) => w[0]).join("")}</span>
              <span className="text-[11.5px]">{n}</span>
              <span className="ms-auto text-[10px] text-muted-foreground">{["Lead", "Agent", "Agent"][i]}</span>
            </div>
          ))}
        </div>
      </Window>
    );
  if (index === 2)
    return (
      <Window icon={<Workflow />} title="Rules">
        <div className="relative overflow-hidden rounded-md border border-border bg-card p-2.5 text-[11.5px] leading-5">
          <p>
            If the subject mentions <span className="rounded bg-muted px-1 font-mono">refund</span>
          </p>
          <p>
            assign to <span className="font-medium">Billing</span>, tag <span className="rounded bg-muted px-1 font-mono">money</span>
          </p>
          <span aria-hidden="true" className="absolute inset-0 origin-left bg-primary/10" style={style({ scale: `${ramp(0.15, 0.6)} 1` })} />
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-emerald-700 dark:text-emerald-400" style={style({ opacity: ramp(0.65, 0.8) })}>
          <Check className="size-3" strokeWidth={3} /> 12 open threads match
        </div>
      </Window>
    );
  return (
    <Window icon={<Inbox />} title="Refund for order 4471">
      <div className="grid gap-2">
        <div className="w-4/5 rounded-lg bg-muted px-2.5 py-1.5 text-[11px]">Hi, the parcel came back to you. Can I get the money back?</div>
        <div className="ms-auto w-4/5 rounded-lg bg-primary px-2.5 py-1.5 text-[11px] text-primary-foreground" style={style({ opacity: ramp(0.35, 0.5), translate: `0 calc(6px * (1 - ${ramp(0.35, 0.5)}))` })}>
          It has, and the refund is on its way. Expect it within three days.
        </div>
        <div className="ms-auto flex items-center gap-1 text-[10px] text-muted-foreground [&_svg]:size-3" style={style({ opacity: ramp(0.7, 0.85) })}>
          <Send /> Sent by Diego, drafted by Ama
        </div>
      </div>
    </Window>
  );
}
