"use client";

import { AgentAvatar, type AgentAvatarProps } from "@/components/ui/some-uiux/illustrations/agent-avatar/agent-avatar";

export const title = "Variants";

const ITEMS: { name: string; code: string; props: Pick<AgentAvatarProps, "shape" | "cloud"> }[] = [
  { name: "Head", code: 'shape="head"', props: { shape: "head" } },
  { name: "Puffs", code: 'shape="cloud" cloud="puffs"', props: { shape: "cloud", cloud: "puffs" } },
  { name: "Soft", code: 'cloud="soft"', props: { shape: "cloud", cloud: "soft" } },
  { name: "Flat", code: 'cloud="flat"', props: { shape: "cloud", cloud: "flat" } },
];

export default function AgentAvatarVariants() {
  return (
    <>
      <p className="max-w-[62ch] px-1 pt-1 text-[13.5px] text-muted-foreground">The pebble head, or one of three clouds with pill eyes. Same states, same motion, same props; only the body and the eyes change.</p>
      <div className="grid grid-cols-2 gap-4 py-2 md:grid-cols-4">
        {ITEMS.map((it) => (
          <figure key={it.name} className="m-0 flex flex-col items-center gap-1 rounded-2xl border bg-card p-3">
            <AgentAvatar size={150} label={`${it.name} avatar`} paused {...it.props} />
            <figcaption className="text-center">
              <div className="text-[13.5px] font-medium">{it.name}</div>
              <code className="text-[11.5px] text-muted-foreground">{it.code}</code>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
