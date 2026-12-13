"use client";

import { useState } from "react";
import { MessagesSquare, Rss } from "lucide-react";
import { FooterBento, type FooterBentoBar } from "@/components/ui/some-uiux/blocks/marketing/footer-bento";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Footer Bento";
export const flush = true;

const noNav = (_href: string, e: { preventDefault: () => void }) => e.preventDefault();

const Mark = () => (
  <span className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight text-foreground">
    <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
      <rect x="2" y="2" width="16" height="16" rx="5" fill="currentColor" />
      <path d="M6.5 13.5V6.5h7M6.5 10h5" stroke="var(--background)" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
    Fieldnote
  </span>
);

// Oct 15 to Nov 13, 2026, oldest first: a slow day on Oct 27 and a short outage on Nov 6.
const INCIDENTS: FooterBentoBar[] = Array.from({ length: 30 }, (_, i) => {
  const label = new Date(Date.UTC(2026, 9, 15 + i)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  if (i === 12) return { state: "degraded", label: `${label}: slow exports for 22 min` };
  if (i === 22) return { state: "outage", label: `${label}: sign-in down for 9 min` };
  return { state: "ok", label: `${label}: no issues` };
});
const CLEAN: FooterBentoBar[] = INCIDENTS.map((b) => (typeof b === "string" ? b : { state: "ok", label: b.label?.replace(/:.*/, ": no issues") }));

export default function FooterBentoExample() {
  const [status, setStatus] = useState<"incidents" | "normal">("incidents");
  const [newsletter, setNewsletter] = useState(true);
  const [release, setRelease] = useState(true);
  return (
    <>
      <div className="w-full py-10">
        <FooterBento
          brand={<Mark />}
          brandLabel="Fieldnote"
          headline={
            <>
              Interface blocks with taste,
              <br />
              shipped as source.
            </>
          }
          origin="Made in Lisbon"
          socials={[
            { href: "#community", label: "Community forum", icon: <MessagesSquare /> },
            { href: "#feed", label: "Release feed", icon: <Rss /> },
            { href: "mailto:hello@fieldnote.example" },
          ]}
          newsletter={
            newsletter
              ? {
                  title: "Release notes, once a month.",
                  description: "New blocks, fixes and why we made them.",
                  note: "One email a month. Leave with one click.",
                  onSubscribe: (email) => {
                    // Stands in for your mailing-list call: an error string shows under the field.
                    const { promise, resolve } = Promise.withResolvers<string | undefined>();
                    setTimeout(() => resolve(email.endsWith(".test") ? "That domain does not take mail." : undefined), 700);
                    return promise;
                  },
                }
              : undefined
          }
          columns={[
            { title: "Product", links: [{ label: "Components", href: "#components" }, { label: "Blocks", href: "#blocks" }, { label: "Templates", href: "#templates", badge: "New" }, { label: "Pricing", href: "#pricing" }, { label: "Changelog", href: "#changelog" }] },
            { title: "Resources", links: [{ label: "Documentation", href: "#docs" }, { label: "Installation", href: "#install" }, { label: "Design guide", href: "#guide" }, { label: "Showcase", href: "#showcase" }] },
            { title: "Company", links: [{ label: "About", href: "#about" }, { label: "Journal", href: "#journal" }, { label: "Careers", href: "#careers", badge: "2 open" }, { label: "Contact", href: "#contact" }] },
          ]}
          release={release ? { date: "Nov 8", version: "v3.2", title: "Floating navbar and ⌘K search", highlights: ["Six new app navbars", "One shared brand mark"], href: "#changelog" } : undefined}
          status={
            status === "incidents"
              ? { headline: "Minor issues this month", href: "#status", uptime: "99.93% uptime · 2 incidents", bars: INCIDENTS }
              : { headline: "All systems normal", href: "#status", uptime: "100% uptime · no incidents", bars: CLEAN }
          }
          copyright="© 2026 Fieldnote Studio. All rights reserved."
          legal={[{ label: "Privacy", href: "#privacy" }, { label: "Terms", href: "#terms" }, { label: "Cookies", href: "#cookies" }]}
          onNavigate={noNav}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Status">
            <SegmentedControl
              aria-label="Status"
              size="sm"
              value={status}
              onValueChange={(v) => setStatus(v as "incidents" | "normal")}
              options={[
                { value: "incidents", label: "With incidents" },
                { value: "normal", label: "All normal" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Tiles">
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" aria-pressed={newsletter} className={newsletter ? PRESSED : UNPRESSED} onClick={() => setNewsletter((v) => !v)}>
                Newsletter
              </Button>
              <Button variant="secondary" size="sm" aria-pressed={release} className={release ? PRESSED : UNPRESSED} onClick={() => setRelease((v) => !v)}>
                Release
              </Button>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
