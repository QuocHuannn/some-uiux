"use client";

import { useState } from "react";
import { DisplayHeading } from "@/components/ui/some-uiux/blocks/marketing/display-heading";
import { FrameCell, FrameGrid, FrameRoot, FrameSection, type FrameTone } from "@/components/ui/some-uiux/blocks/marketing/frame";
import { Button } from "@/components/ui/some-uiux/button";
import { Progress } from "@/components/ui/some-uiux/progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Badge } from "@/components/ui/some-uiux/badge";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Frame";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const mini = "flex flex-col gap-2 rounded-xl border bg-card p-3 text-[12.5px]";
const cellTitle = "mt-5 text-[15px] font-semibold";
const cellText = "mt-1.5 text-[14px] leading-6 text-muted-foreground";

export default function FrameExample() {
  const [tone, setTone] = useState<FrameTone>("accent");
  const [cols, setCols] = useState<1 | 2 | 3 | 4>(2);
  const [ticks, setTicks] = useState(true);
  const [bleed, setBleed] = useState(false);
  const [notify, setNotify] = useState(true);
  const [quiet, setQuiet] = useState(false);

  return (
    <>
      <div className="bg-background text-foreground">
        <FrameRoot maxWidth="1040px">
          <FrameSection ticks={ticks}>
            <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-14">
              <div className="flex min-w-0 flex-col gap-5">
                <DisplayHeading accent="marker" highlight="without the group chat" size="md">
                  Shift rotas without the group chat.
                </DisplayHeading>
              </div>
              <div className="flex min-w-0 flex-col gap-6 lg:pb-2">
                <p className="max-w-md text-[15px] leading-7 text-muted-foreground sm:text-[16px]">Lantern Rota keeps the shift rota where the shifts are. Swaps, gaps and hours, in one place.</p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="lg">Plan a week</Button>
                  <Button size="lg" variant="ghost">
                    See a rota
                  </Button>
                </div>
              </div>
            </div>
          </FrameSection>
          <FrameSection pad="none" ticks={ticks}>
            <FrameGrid cols={cols} ticks={ticks}>
              <FrameCell>
                <div className={mini}>
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Tue 14, late shift</span>
                    <Badge>Open</Badge>
                  </div>
                  <p className="text-muted-foreground">Ada asked to swap with Kofi</p>
                  <div className="flex gap-2">
                    <Button size="xs">Approve</Button>
                    <Button size="xs" variant="secondary">
                      Decline
                    </Button>
                  </div>
                </div>
                <h3 className={cellTitle}>Swaps settle themselves</h3>
                <p className={cellText}>Ask once. The person on the other side answers from their phone.</p>
              </FrameCell>
              <FrameCell>
                <div className={mini}>
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Friday cover</span>
                    <span className="text-muted-foreground tabular-nums">7 of 9</span>
                  </div>
                  <Progress value={7} max={9} aria-label="Friday cover, 7 of 9 filled" valueLabel="none" tone="accent" />
                  <p className="text-muted-foreground">Two evenings still open</p>
                </div>
                <h3 className={cellTitle}>Gaps show before Friday</h3>
                <p className={cellText}>Open shifts are counted per evening, so you can fill them early.</p>
              </FrameCell>
              <FrameCell>
                <div className={mini}>
                  <Switch checked={notify} onCheckedChange={setNotify} label="Tell the team when a shift moves" />
                  <Switch checked={quiet} onCheckedChange={setQuiet} label="Quiet hours, 22:00 to 07:00" />
                </div>
                <h3 className={cellTitle}>Quiet by default</h3>
                <p className={cellText}>The team hears about a change when it matters to them.</p>
              </FrameCell>
              <FrameCell>
                <div className={mini}>
                  <div className="flex items-center justify-between">
                    <span className="font-medium">This week</span>
                    <span className="text-muted-foreground tabular-nums">38 h</span>
                  </div>
                  <Progress value={38} max={40} aria-label="38 of 40 hours" valueLabel="none" tone="accent" />
                  <p className="text-muted-foreground">Under the 40 hour cap</p>
                </div>
                <h3 className={cellTitle}>Hours stay honest</h3>
                <p className={cellText}>Totals update as the rota moves, and the cap is a line, not a surprise.</p>
              </FrameCell>
            </FrameGrid>
          </FrameSection>
          <FrameSection tone={tone} bleed={bleed} ticks={ticks} pad="md">
            <p className="text-[28px] leading-9 font-semibold tracking-[-0.03em] sm:text-[40px] sm:leading-[44px]">Open the rota on Monday. Close the chat.</p>
          </FrameSection>
        </FrameRoot>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Closing row">
            <SegmentedControl
              aria-label="Closing row"
              size="sm"
              value={tone}
              onValueChange={(v) => setTone(v as FrameTone)}
              options={[
                { value: "default", label: "Default" },
                { value: "muted", label: "Muted" },
                { value: "accent", label: "Accent" },
                { value: "dark", label: "Dark" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Columns">
            <SegmentedControl
              aria-label="Columns"
              size="sm"
              value={String(cols)}
              onValueChange={(v) => setCols(Number(v) as 1 | 2 | 3 | 4)}
              options={[
                { value: "1", label: "1" },
                { value: "2", label: "2" },
                { value: "3", label: "3" },
                { value: "4", label: "4" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" aria-pressed={ticks} icon={ticks ? <Check /> : undefined} className={ticks ? PRESSED : UNPRESSED} onClick={() => setTicks((v) => !v)}>
            Ticks
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={bleed} icon={bleed ? <Check /> : undefined} className={bleed ? PRESSED : UNPRESSED} onClick={() => setBleed((v) => !v)}>
            Bleed
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
