"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";

export const title = "Button";
export const flush = true;

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Trash = () => (
  <svg {...svg} strokeWidth="1.5">
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" />
  </svg>
);
const Plus = () => (
  <svg {...svg} strokeWidth="1.7">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const Arrow = () => (
  <svg {...svg} strokeWidth="1.7">
    <path d="M3.5 8h9M9 4.5L12.5 8 9 11.5" />
  </svg>
);
const Dots = () => (
  <svg viewBox="0 0 16 16" fill="currentColor">
    <circle cx="3.5" cy="8" r="1.3" />
    <circle cx="8" cy="8" r="1.3" />
    <circle cx="12.5" cy="8" r="1.3" />
  </svg>
);
const Copy = () => (
  <svg {...svg} strokeWidth="1.5">
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
    <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
  </svg>
);

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="flex flex-wrap items-center justify-center gap-2.5">{children}</div>
    </div>
  );
}

export default function ButtonExample() {
  const [saving, setSaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const save = () => {
    setSaving(true);
    timer.current = setTimeout(() => setSaving(false), 1600);
  };

  return (
    <div className="flex flex-col items-center gap-7 px-4 py-10">
      <Group label="Variants">
        <Button>Save changes</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive" icon={<Trash />}>
          Delete
        </Button>
      </Group>
      <Group label="Sizes and icons">
        <Button variant="secondary" size="sm" icon={<Plus />}>
          Add item
        </Button>
        <Button iconRight={<Arrow />}>Continue</Button>
        <Button variant="ghost" icon={<Dots />} aria-label="More" />
        <Button variant="secondary" size="lg">
          Large
        </Button>
      </Group>
      <Group label="Compact and inline">
        <span className="inline-flex items-center gap-px rounded-[10px] border p-0.5">
          <Button variant="ghost" size="xs" icon="−" aria-label="Zoom out" />
          <Button variant="ghost" size="xs" icon="+" aria-label="Zoom in" />
          <Button variant="ghost" size="xs">
            Fit
          </Button>
        </span>
        <Button variant="ghost" size="sm" iconRight={<Kbd size="sm">Esc</Kbd>}>
          Decline
        </Button>
        <Button size="sm" iconRight={<Kbd size="sm" tone="inverse">⏎</Kbd>}>
          Allow
        </Button>
        <Button variant="quiet" size="xs">
          Show more
        </Button>
      </Group>
      <Group label="States">
        <Button variant="secondary" icon={<Copy />} loading={saving} onClick={save}>
          {saving ? "Saving…" : "Click to save"}
        </Button>
        <Button variant="secondary" icon={<Copy />} aria-label="Copy" />
        <Button variant="secondary" disabled>
          Disabled
        </Button>
      </Group>
    </div>
  );
}
