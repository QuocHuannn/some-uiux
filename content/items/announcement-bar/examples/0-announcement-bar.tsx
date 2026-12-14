"use client";

import { useEffect, useState } from "react";
import { AnnouncementBar } from "@/components/ui/some-uiux/blocks/site/announcement-bar";
import { forgetDismissed } from "@/components/ui/some-uiux/blocks/site/site-utils";

export const title = "Announcement Bar";
export const flush = true;

const IDS = ["demo-replays", "demo-launch-week", "demo-maintenance"];
const bar = "overflow-hidden rounded-xl";

export default function AnnouncementBarExample() {
  const [round, setRound] = useState(0);
  // Fixed offsets from mount: the countdowns tick from here. The clock is read after mount so the server render matches.
  const [ends, setEnds] = useState<{ launch: number; maintenance: number }>();
  useEffect(() => {
    const now = Date.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setEnds({ launch: now + ((26 * 60 + 17) * 60 + 7) * 1000, maintenance: now + 73 * 1000 });
  }, []);

  const forget = () => {
    IDS.forEach((id) => forgetDismissed(id));
    setRound((r) => r + 1);
  };

  return (
    <div key={round} className="flex flex-col gap-3 px-4 pt-4 pb-3">
      <AnnouncementBar id={IDS[0]} className={bar} action={{ label: "Read the post", href: "#replays" }} onNavigate={(_, e) => e.preventDefault()}>
        Run replays are here: step through any past run.
      </AnnouncementBar>
      <AnnouncementBar
        id={IDS[1]}
        tone="accent"
        className={bar}
        countdown={ends && { end: ends.launch, label: "Ends in" }}
        action={{ label: "Get 30% off", href: "#pricing" }}
        onNavigate={(_, e) => e.preventDefault()}
      >
        Launch week: every plan 30% off.
      </AnnouncementBar>
      <AnnouncementBar id={IDS[2]} tone="warning" className={bar} countdown={ends && { end: ends.maintenance, label: "Starts in" }}>
        Scheduled maintenance on the EU region.
      </AnnouncementBar>
      <AnnouncementBar
        id="demo-release"
        tone="neutral"
        dismissible={false}
        persist={false}
        className={bar}
        action={{ label: "See what changed", href: "#changelog" }}
        onNavigate={(_, e) => e.preventDefault()}
      >
        Version 4.2 shipped with faster cold starts.
      </AnnouncementBar>
      <button type="button" onClick={forget} className="mt-1 self-start cursor-pointer rounded-md px-2 py-1 text-[12px] text-muted-foreground hover:text-foreground">
        Forget dismissals
      </button>
    </div>
  );
}
