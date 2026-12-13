"use client";

import { useState, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Tabs, TabsContent, TabsList, TabsTrigger, type TabsActivation, type TabsSize, type TabsVariant } from "@/components/ui/some-uiux/tabs";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Tabs";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Pulse = () => (
  <svg {...svg}>
    <path d="M1.5 8h3l2-4.5 3 9 2-4.5h3" />
  </svg>
);
const Play = () => (
  <svg {...svg}>
    <circle cx="8" cy="8" r="6.25" />
    <path d="M6.75 5.75v4.5L10.25 8z" />
  </svg>
);
const Wrench = () => (
  <svg {...svg} viewBox="0 0 24 24" strokeWidth={2.25}>
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z" />
  </svg>
);
const Sliders = () => (
  <svg {...svg}>
    <path d="M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6M10 3v3M6 10v3" />
  </svg>
);
const Key = () => (
  <svg {...svg}>
    <circle cx="5" cy="11" r="2.5" />
    <path d="M6.8 9.2L13 3M10.5 5.5l1.5 1.5" />
  </svg>
);
const Bell = () => (
  <svg {...svg}>
    <path d="M4 11.5V7a4 4 0 0 1 8 0v4.5l1 1H3zM6.5 13.5a1.6 1.6 0 0 0 3 0" />
  </svg>
);
const Card = () => (
  <svg {...svg}>
    <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
    <path d="M2 6.5h12" />
  </svg>
);

const OVERFLOW = ["Runs", "Agents", "Tools", "Memory", "Approvals", "Usage", "Logs", "Settings"];

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="text-[12.5px] leading-4 text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return <div className="rounded-[12px] border border-dashed px-4 py-5 text-[13px] text-muted-foreground">{children}</div>;
}

export default function TabsExample() {
  const [variant, setVariant] = useState<TabsVariant>("underline");
  const [size, setSize] = useState<TabsSize>("md");
  const [activation, setActivation] = useState<TabsActivation>("automatic");
  const common = { variant, size, activationMode: activation };

  return (
    <div className="flex flex-col gap-8 py-2">
      <Section label="Icons and counts">
        <Tabs {...common} defaultValue="activity">
          <TabsList aria-label="Run views">
            <TabsTrigger value="activity" icon={<Pulse />}>
              Activity
            </TabsTrigger>
            <TabsTrigger value="runs" icon={<Play />} badge={12}>
              Runs
            </TabsTrigger>
            <TabsTrigger value="tools" icon={<Wrench />} badge={3}>
              Tools
            </TabsTrigger>
            <TabsTrigger value="settings" icon={<Sliders />} disabled>
              Settings
            </TabsTrigger>
          </TabsList>
          <TabsContent value="activity">
            <Panel>12 calls in the last minute, 1 waiting for approval.</Panel>
          </TabsContent>
          <TabsContent value="runs">
            <Panel>12 runs today: 11 finished, 1 still running.</Panel>
          </TabsContent>
          <TabsContent value="tools">
            <Panel>3 tools connected: Forge, Huddle and Web search.</Panel>
          </TabsContent>
        </Tabs>
      </Section>

      <Section label="Full width">
        <Tabs {...common} fullWidth defaultValue="day">
          <TabsList aria-label="Range">
            <TabsTrigger value="day">Day</TabsTrigger>
            <TabsTrigger value="week">Week</TabsTrigger>
            <TabsTrigger value="month">Month</TabsTrigger>
          </TabsList>
        </Tabs>
      </Section>

      <Section label="Overflow: scrolls sideways, edges fade">
        <Tabs {...common} defaultValue="Approvals">
          <TabsList aria-label="Workspace" className="max-w-[384px]">
            {OVERFLOW.map((t) => (
              <TabsTrigger key={t} value={t} badge={t === "Approvals" ? 2 : undefined}>
                {t}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </Section>

      <Section label="Vertical: a sidebar next to the panel (↑ ↓ to move)">
        <Tabs {...common} orientation="vertical" defaultValue="general">
          <TabsList aria-label="Settings" className="w-[192px] flex-none">
            <TabsTrigger value="general" icon={<Sliders />}>
              General
            </TabsTrigger>
            <TabsTrigger value="keys" icon={<Key />} badge={2}>
              API keys
            </TabsTrigger>
            <TabsTrigger value="notifications" icon={<Bell />}>
              Notifications
            </TabsTrigger>
            <TabsTrigger value="billing" icon={<Card />}>
              Billing
            </TabsTrigger>
          </TabsList>
          <div className="min-w-0 flex-1">
            <TabsContent value="general">
              <Panel>Workspace name, default model and time zone.</Panel>
            </TabsContent>
            <TabsContent value="keys">
              <Panel>2 keys: one for production, one for staging.</Panel>
            </TabsContent>
            <TabsContent value="notifications">
              <Panel>Email and Huddle alerts for failed runs and approvals.</Panel>
            </TabsContent>
            <TabsContent value="billing">
              <Panel>Pro plan, renews on 1 December.</Panel>
            </TabsContent>
          </div>
        </Tabs>
      </Section>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl
              size="sm"
              aria-label="Variant"
              value={variant}
              onValueChange={(v) => setVariant(v as TabsVariant)}
              options={[
                { value: "underline", label: "Underline" },
                { value: "pill", label: "Pill" },
                { value: "button", label: "Button" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl
              size="sm"
              aria-label="Size"
              value={size}
              onValueChange={(v) => setSize(v as TabsSize)}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Activation">
            <SegmentedControl
              size="sm"
              aria-label="Activation"
              value={activation}
              onValueChange={(v) => setActivation(v as TabsActivation)}
              options={[
                { value: "automatic", label: "Automatic" },
                { value: "manual", label: "Manual" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
