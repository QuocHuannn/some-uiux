"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { UserMenu, type UserMenuTheme, type UserPresence } from "@/components/ui/some-uiux/user-menu";
import { ExamplePanel, PRESSED } from "@/components/docs/example-kit";

export const title = "User Menu";
export const flush = true;

const OFF = "bg-transparent text-muted-foreground dark:bg-transparent";
const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 1.5 } as const;
const Check = ({ className }: { className?: string }) => (
  <svg {...svg} className={className}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const Bell = () => (
  <svg {...svg}>
    <path d="M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3zM6.5 14h3" />
  </svg>
);
const Sparkle = () => (
  <svg viewBox="0 0 12 12" fill="currentColor" className="size-3 text-indigo-500" aria-hidden>
    <path d="M6 0.5 7.3 4.7 11.5 6 7.3 7.3 6 11.5 4.7 7.3 0.5 6 4.7 4.7z" />
  </svg>
);

const ROWS = [
  { id: "a41f9c2", title: "Cache the model list per workspace", when: "6 min ago", state: "Live", dot: "bg-emerald-500" },
  { id: "9be07d1", title: "Retry tool calls after a 429", when: "2 h ago", state: "Live", dot: "bg-emerald-500" },
  { id: "3c88e10", title: "Trace waterfall: collapse idle spans", when: "Yesterday", state: "Rolled back", dot: "bg-amber-500" },
];

export default function UserMenuExample() {
  const [theme, setTheme] = useState<UserMenuTheme>("system");
  const [status, setStatus] = useState<UserPresence>("available");
  const [withStatus, setWithStatus] = useState(true);
  const [slow, setSlow] = useState(true);
  const [withBadge, setWithBadge] = useState(true);

  return (
    <div className="px-4 py-4">
      <div className="mx-auto w-full max-w-[576px] rounded-xl border bg-card">
        <div className="flex items-center justify-between gap-3 border-b px-3 py-1">
          <div className="flex items-baseline gap-1.5 text-[13px]">
            <span className="font-medium">Harbor Labs</span>
            <span className="text-muted-foreground">/</span>
            <span className="text-muted-foreground">support-agent</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Notifications" className="relative grid size-8 place-items-center rounded-lg text-muted-foreground [&_svg]:size-4">
              <Bell />
              <span className="absolute top-1.5 right-2 size-1.5 rounded-full bg-red-500" />
            </button>
            <UserMenu
              user={{ name: "Maya Okafor", email: "maya@harborlabs.dev", plan: "Pro" }}
              items={[
                [
                  { id: "profile", label: "Profile" },
                  { id: "billing", label: "Billing" },
                ],
                [{ id: "keys", label: "Keyboard shortcuts" }],
              ]}
              theme={theme}
              onThemeChange={setTheme}
              status={withStatus ? status : undefined}
              onStatusChange={withStatus ? setStatus : undefined}
              onSignOut={() => new Promise((r) => setTimeout(r, slow ? 1500 : 0))}
              badge={withBadge ? <Sparkle /> : undefined}
              badgeLabel={withBadge ? "Pro" : undefined}
              showName
            />
          </div>
        </div>
        <div className="px-4 pt-3 pb-[14px]">
          <div className="flex items-baseline justify-between text-[13px]">
            <span className="font-medium">Deployments</span>
            <span className="text-[12px] text-muted-foreground">support-agent · production</span>
          </div>
          <ul className="mt-[7px] text-[13px]">
            {ROWS.map((r) => (
              <li key={r.id} className="flex items-center gap-3 border-t py-2 first:border-t-0">
                <span className={`size-1.5 flex-none rounded-full ${r.dot}`} />
                <span className="min-w-0 flex-1 truncate">{r.title}</span>
                <span className="w-[72px] font-mono text-[12.5px] text-muted-foreground">{r.id}</span>
                <span className="w-[80px] text-right text-muted-foreground">{r.when}</span>
                <span className="w-[76px] text-right text-[12.5px]">{r.state}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-[11px] text-center text-[12px] text-muted-foreground">Open the menu: arrows, Home/End, letters, Left/Right in the switches, Esc.</p>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={withStatus} icon={withStatus ? <Check className="-ml-0.5" /> : undefined} className={withStatus ? PRESSED : OFF} onClick={() => setWithStatus((v) => !v)}>
            Status
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={slow} icon={slow ? <Check className="-ml-0.5" /> : undefined} className={slow ? PRESSED : OFF} onClick={() => setSlow((v) => !v)}>
            Slow sign out
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={withBadge} icon={withBadge ? <Check className="-ml-0.5" /> : undefined} className={withBadge ? PRESSED : OFF} onClick={() => setWithBadge((v) => !v)}>
            Badge
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
