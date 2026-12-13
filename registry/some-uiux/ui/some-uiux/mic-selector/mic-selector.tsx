"use client";
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/ui/mic-selector.tsx @1909af6.
   Rewritten for some-uiux on the kit Menu: a device list you pass or the browser's own, a mute switch, an honest level
   preview (only from a source you give), and no permission prompt unless the person asks for device names. */

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu, type MenuItem, type MenuSection } from "@/components/ui/some-uiux/menu";
import { LiveWaveform } from "@/components/ui/some-uiux/live-waveform/live-waveform";
import { useAudioDevices, type AudioDevice } from "./use-audio-devices";

export { cleanDeviceLabel, useAudioDevices, type AudioDevice, type AudioDevices } from "./use-audio-devices";

export interface MicSelectorLabels {
  /** Section heading over the devices. */
  devices: string;
  mute: string;
  /** The row that asks for access so the browser shows real names. */
  showNames: string;
  showNamesHint: string;
  noDevices: string;
  unsupported: string;
  level: string;
  muted: string;
  /** Trigger text before the list is read. */
  loading: string;
}

export const MIC_SELECTOR_LABELS: MicSelectorLabels = {
  devices: "Microphone",
  mute: "Mute microphone",
  showNames: "Show device names",
  showNamesHint: "Asks for microphone access once",
  noDevices: "No microphone found",
  unsupported: "Microphones are not available here",
  level: "Input level",
  muted: "Muted",
  loading: "Looking for microphones…",
};

export interface MicSelectorProps {
  /** Your own list (a native app, a call SDK). Without it the browser's microphones are listed (useAudioDevices). */
  devices?: AudioDevice[];
  /** The chosen device id. Default the first device. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  muted?: boolean;
  defaultMuted?: boolean;
  onMutedChange?: (muted: boolean) => void;
  /** Source of the level preview in the open menu: the stream you opened on this device, an analyser, or a level 0..1. No source, no preview. */
  stream?: MediaStream | null;
  analyser?: AnalyserNode | null;
  level?: number;
  /** Where the menu opens. Default "auto" (the side with more room). */
  side?: "top" | "bottom" | "auto";
  align?: "start" | "end";
  disabled?: boolean;
  labels?: Partial<MicSelectorLabels>;
  className?: string;
}

const MicGlyph = ({ off }: { off?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="5.75" y="1.75" width="4.5" height="8" rx="2.25" />
    <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.25" />
    {off && <path d="M2.5 2.5l11 11" />}
  </svg>
);
const Chevrons = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5.5 6.25 8 3.75l2.5 2.5M5.5 9.75 8 12.25l2.5-2.5" />
  </svg>
);

/**
 * A microphone picker: a trigger with the device name, and a menu with the devices (one checked), a mute switch and, while
 * open and unmuted, a level preview from the source you pass. With the browser's list, names stay generic until the person
 * picks "Show device names", which asks for access once and closes the stream at once. Nothing is switched here: you get
 * the id and open the microphone yourself.
 */
export function MicSelector({
  devices: given,
  value,
  defaultValue,
  onValueChange,
  muted: mutedProp,
  defaultMuted = false,
  onMutedChange,
  stream,
  analyser,
  level,
  side = "auto",
  align = "start",
  disabled,
  labels: labelsProp,
  className,
}: MicSelectorProps) {
  const L = { ...MIC_SELECTOR_LABELS, ...labelsProp };
  const browser = useAudioDevices("audioinput");
  const devices = given ?? browser.devices;
  const own = !given;
  const [picked, setPicked] = useState(defaultValue);
  const [mutedOwn, setMutedOwn] = useState(defaultMuted);
  const [open, setOpen] = useState(false);
  const muted = mutedProp ?? mutedOwn;
  const chosenId = value ?? picked;
  const current = devices.find((d) => d.id === chosenId) ?? devices[0];
  const hasSource = !!stream || !!analyser || level !== undefined;

  const setMuted = (next: boolean) => {
    if (mutedProp === undefined) setMutedOwn(next);
    onMutedChange?.(next);
  };

  const deviceItems: MenuItem[] = devices.length
    ? devices.map((d) => ({ id: `dev:${d.id}`, label: d.label, textValue: d.label, kind: "radio", checked: d.id === current?.id }))
    : [{ id: "none", label: own && !browser.supported ? L.unsupported : L.noDevices, disabled: true }];
  if (own && browser.supported && !browser.labelled && devices.length) {
    deviceItems.push({ id: "names", label: L.showNames, description: browser.error ?? L.showNamesHint });
  }
  const sections: MenuSection[] = [
    { id: "devices", label: L.devices, items: deviceItems },
    { id: "input", items: [{ id: "mute", label: L.mute, kind: "switch", checked: muted, icon: <MicGlyph off /> }] },
  ];

  let header: ReactNode;
  if (hasSource) {
    header = (
      <div className="flex h-5 items-center justify-between gap-3 px-0.5">
        <span className="text-[12px] text-muted-foreground">{L.level}</span>
        {muted ? (
          <span className="text-[12px] font-medium text-muted-foreground">{L.muted}</span>
        ) : (
          <LiveWaveform active={open && !muted} stream={stream} analyser={analyser} level={level} height={20} barWidth={2} barGap={1} sensitivity={1.4} className="w-24 text-[color:var(--su-accent,var(--primary))]" />
        )}
      </div>
    );
  }

  const name = own && browser.loading && !devices.length ? L.loading : current?.label ?? L.noDevices;
  return (
    <Menu
      aria-label={L.devices}
      items={sections}
      side={side}
      align={align}
      width={288}
      header={header}
      open={open}
      onOpenChange={setOpen}
      onSelect={(item) => {
        if (item.id === "mute") setMuted(!muted);
        else if (item.id === "names") void browser.requestAccess();
        else if (item.id.startsWith("dev:")) {
          const id = item.id.slice(4);
          if (value === undefined) setPicked(id);
          onValueChange?.(id);
        }
      }}
      trigger={
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled}
          aria-label={`${L.devices}: ${name}${muted ? `, ${L.muted.toLowerCase()}` : ""}`}
          className={cn("w-48 max-w-full justify-start gap-1.5 px-2 text-foreground [&>span.relative]:min-w-0 [&>span.relative]:flex-1", className)}
          icon={<MicGlyph off={muted} />}
          iconRight={<Chevrons />}
        >
          <span className="block truncate text-left">{name}</span>
        </Button>
      }
    />
  );
}

export default MicSelector;
