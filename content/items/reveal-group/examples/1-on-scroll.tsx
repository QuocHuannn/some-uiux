"use client";

import { RevealGroup } from "@/components/ui/some-uiux/reveal-group/reveal-group";
import { ExamplePanel } from "@/components/docs/example-kit";
import { FEATURES, FeatureCard } from "./features";

export const title = "On scroll";
export const flush = true;

const STEPS = [
  { n: "01", title: "Connect a model", body: "Pick a provider key or bring your own endpoint." },
  { n: "02", title: "Give it tools", body: "Switch on the actions this agent may take." },
  { n: "03", title: "Set a budget", body: "Cap tokens and spend before the first run." },
  { n: "04", title: "Watch it work", body: "Follow each step live and step in when asked." },
];

export default function OnScrollExample() {
  return (
    <>
      <div
        role="region"
        aria-label="Scroll to reveal the sections"
        tabIndex={0}
        className="h-[560px] overflow-y-auto overscroll-contain bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div className="mx-auto max-w-[720px] px-6 pt-14 pb-24">
          <RevealGroup preset="blur-slide" stagger={100}>
            <p className="text-[13px] font-medium text-muted-foreground">Get started</p>
            <h3 className="mt-2 text-[28px] leading-tight font-semibold tracking-tight">From key to first run in four steps</h3>
          </RevealGroup>
          <RevealGroup as="ol" itemAs="li" once={false} className="mt-8 grid gap-3" itemClassName="flex gap-4 rounded-xl border border-border bg-card p-4">
            {STEPS.map((s) => (
              <div key={s.n} className="contents">
                <span className="font-mono text-[13px] text-muted-foreground tabular-nums">{s.n}</span>
                <span>
                  <span className="block text-[14px] font-medium">{s.title}</span>
                  <span className="mt-0.5 block text-[13px] text-muted-foreground">{s.body}</span>
                </span>
              </div>
            ))}
          </RevealGroup>
          <div className="h-[200px]" />
          <RevealGroup preset="scale" once={false} className="grid gap-3 sm:grid-cols-2">
            {FEATURES.slice(0, 4).map((f) => (
              <FeatureCard key={f.title} {...f} />
            ))}
          </RevealGroup>
        </div>
      </div>
      <ExamplePanel>
        <p className="text-center text-[12px] text-muted-foreground">Scroll inside the preview: the steps and cards replay each time they come back into view</p>
      </ExamplePanel>
    </>
  );
}
