"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { UiSoundControl, UiSoundProvider, useUiSound, type UiSoundRecipe } from "@/components/ui/some-uiux/ui-sounds/ui-sounds";

export const title = "A choice that is remembered";

/** A sound of your own: one low, woody knock in place of the bell. */
const KNOCK: UiSoundRecipe = [
  { hz: 196, to: 140, wave: "triangle", peak: 0.4, attack: 0.003, length: 0.1 },
  { at: 0.13, hz: 196, to: 140, wave: "triangle", peak: 0.36, attack: 0.003, length: 0.12 },
];

function Settings() {
  const { enabled, play } = useUiSound();
  const [doorbell, setDoorbell] = useState(true);
  const [quiet, setQuiet] = useState(false);
  return (
    <section aria-labelledby="sound-settings" className="mx-auto w-full max-w-md rounded-2xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5">
      <h3 id="sound-settings" className="text-[15px] font-semibold tracking-[-0.01em]">
        Sound
      </h3>
      <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">Kept in this browser. Messages always show on screen too.</p>
      <div className="mt-4 divide-y border-y">
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
          <span className="text-[13.5px] font-medium">Interface sounds</span>
          <UiSoundControl showState showVolume />
        </div>
        {/* The attribute on the row is enough for the switch inside it. */}
        <div data-su-sound="auto" className="flex min-h-14 items-center justify-between gap-4 py-2.5">
          <span className="min-w-0">
            <span className="block text-[13.5px] font-medium">Knock for new messages</span>
            <span className="block text-[12.5px] text-muted-foreground">Two low knocks, also from another tab</span>
          </span>
          <Switch aria-label="Knock for new messages" checked={doorbell} onCheckedChange={setDoorbell} />
        </div>
        <div className="flex min-h-14 items-center justify-between gap-4 py-2.5">
          <span className="min-w-0">
            <span className="block text-[13.5px] font-medium">Quiet after 20:00</span>
            <span className="block text-[12.5px] text-muted-foreground">This row has no attribute, so it stays silent</span>
          </span>
          <Switch aria-label="Quiet after 20:00" checked={quiet} onCheckedChange={setQuiet} />
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <Button variant="secondary" disabled={!enabled || !doorbell} onClick={() => play("notify", { background: true })}>
          Try the knock
        </Button>
      </div>
    </section>
  );
}

export default function AChoiceThatIsRememberedExample() {
  return (
    <UiSoundProvider storageKey="su-demo-sounds" sounds={{ notify: KNOCK }}>
      <Settings />
    </UiSoundProvider>
  );
}
