"use client";

import { useState } from "react";
import { ReplyWall } from "@/components/ui/some-uiux/blocks/marketing/reply-wall";
import type { SocialPostData } from "@/components/ui/some-uiux/social-post";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Reply Wall";
export const flush = true;

const post = (id: string, name: string, handle: string, text: string, date: string, avatar?: string): SocialPostData => ({
  id,
  name,
  handle,
  text,
  date,
  avatar: avatar ? `/demo/avatars/${avatar}.svg` : undefined,
  href: `https://murmur.example/${handle}/posts/${id}`,
});

// Fictional people replying on a fictional network to the launch of a fictional product.
const POSTS: SocialPostData[] = [
  post("p1", "Maya Okafor", "maya_ships", "Swapped our overnight run log for the approval card. Support stopped asking what the agent did while we slept.", "2026-11-24", "maya-okafor"),
  post("p2", "Rafa Moreno", "rafamoreno", "the keyboard paths in the inbox beat the ones in our own app", "2026-11-20"),
  post("p3", "Lena Fischer", "lenafischer", "Dropped the cost meter into our admin and it read our token counts with zero glue code. Calm design too.", "2026-11-19", "lena-fischer"),
  post("p4", "Sam Adeyemi", "samadeyemi", "Looks lovely.", "2026-11-15"),
  post("p5", "Jonas Berg", "jonasberg", "first trace waterfall I've seen that a product manager can actually read", "2026-11-23", "jonas-berg"),
  post("p6", "Leo Duarte", "leoduarte", "Finally an empty state that tells you why it's empty.\n\nTiny detail. Huge difference.", "2026-11-21", "leo-duarte"),
  post("p7", "Ana Costa", "anacosta", "our release notes page took one afternoon instead of a sprint", "2026-11-17", "ana-costa"),
  post("p8", "Olivia Brandt", "oliviab", "Three columns of working components and not a single mockup. That's the bar now.", "2026-11-14"),
  post("p9", "Aiko Tanaka", "aiko_t", "Installed three blocks, changed one colour, shipped. Dark mode worked on the first try.", "2026-11-22", "aiko-tanaka"),
  post("p10", "Noor Haddad", "noorhaddad", "We had a spinner that said Thinking for four minutes. Swapped it for the step list and the complaints stopped.", "2026-11-21"),
  post("p11", "Theo Lindqvist", "theo_builds", "Owning the source got us through the security review in one meeting.", "2026-11-18", "theo-lindqvist"),
  post("p12", "Linh Tran", "linhtran", "The approval prompt spells out every state, including the request being withdrawn while you're reading it. Rare.", "2026-11-16", "linh-tran"),
];

export default function ReplyWallExample() {
  const [columns, setColumns] = useState<2 | 3 | 4>(3);
  const [speed, setSpeed] = useState(20);
  const [alternate, setAlternate] = useState(false);
  const [still, setStill] = useState(false);
  return (
    <>
      <ReplyWall
        posts={POSTS}
        eyebrow="On launch day"
        title="What people said"
        lead="Replies to our launch post, word for word. Open any card to read it in its thread."
        columns={columns}
        speed={speed}
        alternate={alternate}
        still={still}
        spacing="tight"
        footnote="Sample posts by fictional people."
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Columns">
            <SegmentedControl
              aria-label="Columns"
              size="sm"
              value={String(columns)}
              onValueChange={(v) => setColumns(Number(v) as 2 | 3 | 4)}
              options={[
                { value: "2", label: "2" },
                { value: "3", label: "3" },
                { value: "4", label: "4" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={String(speed)}
              onValueChange={(v) => setSpeed(Number(v))}
              options={[
                { value: "12", label: "12 px/s" },
                { value: "20", label: "20 px/s" },
                { value: "32", label: "32 px/s" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Motion">
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" aria-pressed={alternate} className={alternate ? PRESSED : UNPRESSED} onClick={() => setAlternate((v) => !v)}>
                Alternate
              </Button>
              <Button variant="secondary" size="sm" aria-pressed={still} className={still ? PRESSED : UNPRESSED} onClick={() => setStill((v) => !v)}>
                Still
              </Button>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
