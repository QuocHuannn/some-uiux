"use client";

import { useRef, useState } from "react";
import { FooterMarquee } from "@/components/ui/some-uiux/footer-marquee/footer-marquee";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Inside a scrolling panel";

const noNav = (_href: string, e: { preventDefault: () => void }) => e.preventDefault();
const SPEEDS = { slow: 18, default: 44, brisk: 96 } as const;

export default function InsideAScrollingPanelExample() {
  const box = useRef<HTMLDivElement>(null);
  const [name, setName] = useState("Orchard");
  const [pace, setPace] = useState<keyof typeof SPEEDS>("default");
  const [clock, setClock] = useState("on");
  return (
    <>
      <div ref={box} tabIndex={0} aria-label="Sample page, scroll to the footer" className="h-[460px] overflow-y-auto rounded-2xl border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        <div className="flex flex-col gap-4 px-6 py-10">
          <p className="text-[13px] font-medium text-muted-foreground">Scroll this panel: the footer below reads this box&apos;s scroll, not the page&apos;s.</p>
          {["Cider pressing", "Grafting days", "Winter pruning", "Blossom walks"].map((h, i) => (
            <section key={h} className="rounded-xl bg-muted/50 p-5">
              <h3 className="text-[15px] font-semibold">{h}</h3>
              <p className="mt-1 text-[13.5px] text-muted-foreground">Session {i + 1} of the season. Bring gloves and a flask; tools are on the bench by the shed.</p>
            </section>
          ))}
        </div>
        <FooterMarquee
          wordmark={name}
          tagline="A community orchard open to anyone with an afternoon to spare."
          columns={[
            { title: "Visit", links: [{ label: "Opening days", href: "#days" }, { label: "Getting here", href: "#here" }] },
            { title: "Join in", links: [{ label: "Volunteer", href: "#volunteer" }, { label: "Adopt a tree", href: "#adopt" }, { label: "Donate", href: "#donate" }] },
          ]}
          socials={[]}
          legal={[{ label: "Privacy", href: "#privacy" }]}
          copyright="© 2026 Hillside Orchard Trust"
          clock={clock === "on" ? { timeZone: "Pacific/Auckland", place: "Nelson" } : null}
          speed={SPEEDS[pace]}
          scrollContainer={box}
          onBackToTop={() => box.current?.scrollTo({ top: 0, behavior: "smooth" })}
          onNavigate={noNav}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Name">
            <SegmentedControl
              size="sm"
              aria-label="Name"
              value={name}
              onValueChange={setName}
              options={[
                { value: "Orchard", label: "Orchard" },
                { value: "Fig", label: "Short" },
                { value: "Hillside Orchard Trust", label: "Very long" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Pace">
            <SegmentedControl
              size="sm"
              aria-label="Pace"
              value={pace}
              onValueChange={(v) => setPace(v as keyof typeof SPEEDS)}
              options={[
                { value: "slow", label: "Slow" },
                { value: "default", label: "Default" },
                { value: "brisk", label: "Brisk" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Clock">
            <SegmentedControl
              size="sm"
              aria-label="Clock"
              value={clock}
              onValueChange={setClock}
              options={[
                { value: "on", label: "Shown" },
                { value: "off", label: "Hidden" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
