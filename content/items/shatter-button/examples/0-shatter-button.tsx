"use client";

import { useRef, useState } from "react";
import { Briefcase, Dumbbell, Home, Trees } from "lucide-react";
import { Shatter, ShatterButton } from "@/components/ui/some-uiux/shatter-button/shatter-button";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Shatter Button";
export const flush = true;

const PLACES = [
  { id: "home", name: "Home", line: "18 Linden Row, flat 4", icon: Home, tint: "bg-sky-500/12 text-sky-700 dark:text-sky-300" },
  { id: "studio", name: "Studio", line: "7 Kiln Lane, back door", icon: Briefcase, tint: "bg-amber-500/14 text-amber-700 dark:text-amber-300" },
  { id: "gym", name: "Climbing gym", line: "Quarry Park, gate B", icon: Dumbbell, tint: "bg-violet-500/12 text-violet-700 dark:text-violet-300" },
  { id: "park", name: "Allotment", line: "Plot 31, Mill Road", icon: Trees, tint: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" },
];

export default function ShatterButtonExample() {
  const [kept, setKept] = useState(PLACES.map((p) => p.id));
  const [pending, setPending] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [shards, setShards] = useState("14");
  const undo = useRef<HTMLButtonElement>(null);
  const deleteButtons = useRef(new Map<string, HTMLButtonElement | null>());

  const remove = (id: string) => {
    // A second delete ends the first one's undo window.
    setKept((k) => k.filter((x) => x !== pending || x === id));
    setPending(id);
    setRestoring(false);
  };
  const pendingName = PLACES.find((p) => p.id === pending)?.name;
  const visible = PLACES.filter((p) => kept.includes(p.id));

  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <section aria-labelledby="sb-title" className="w-full max-w-md rounded-xl border border-border bg-card shadow-xs">
          <div className="flex min-h-12 items-center justify-between gap-3 border-b border-border px-4 py-2">
            <h3 id="sb-title" className="text-sm font-medium">
              Saved places
            </h3>
            {pending && (
              <div className="flex min-w-0 items-center gap-2 text-[12.5px] text-muted-foreground">
                <span className="truncate">{restoring ? `Putting ${pendingName} back` : `${pendingName} deleted`}</span>
                <Button
                  ref={undo}
                  size="xs"
                  variant="secondary"
                  aria-disabled={restoring || undefined}
                  onClick={() => {
                    if (!restoring) setRestoring(true);
                  }}
                >
                  Undo
                </Button>
              </div>
            )}
          </div>
          <ul aria-label="Saved places" className="px-3 pt-3 pb-1">
            {visible.map((p) => {
              const Icon = p.icon;
              const isPending = p.id === pending;
              return (
                <li key={p.id}>
                  <Shatter
                    shards={Number(shards)}
                    broken={isPending && !restoring}
                    onBrokenChange={(b) => b && remove(p.id)}
                    focusAfter={() => undo.current}
                    onRestored={() => {
                      if (!isPending) return;
                      setPending(null);
                      setRestoring(false);
                      deleteButtons.current.get(p.id)?.focus();
                    }}
                  >
                    {/* Spacing is padding inside the row, so a closed gap leaves nothing behind. */}
                    <div className="pb-2">
                    <div className="flex items-center gap-3 rounded-lg bg-muted/45 px-3 py-2.5">
                      <span className={`grid size-9 shrink-0 place-items-center rounded-full ${p.tint}`}>
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{p.name}</p>
                        <p className="truncate text-[12.5px] text-muted-foreground">{p.line}</p>
                      </div>
                      <ShatterButton ref={(el) => void deleteButtons.current.set(p.id, el)} aria-label={`Delete ${p.name}`}>
                        Delete
                      </ShatterButton>
                    </div>
                    </div>
                  </Shatter>
                </li>
              );
            })}
            {visible.length === 0 && <li className="pt-4 pb-6 text-center text-[13px] text-muted-foreground">No saved places</li>}
          </ul>
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shards">
            <SegmentedControl
              aria-label="Shards"
              size="sm"
              value={shards}
              onValueChange={setShards}
              options={[
                { value: "8", label: "8" },
                { value: "14", label: "14" },
                { value: "24", label: "24" },
              ]}
            />
          </PanelRow>
          <PanelRow label="List">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setKept(PLACES.map((p) => p.id));
                setPending(null);
                setRestoring(false);
              }}
            >
              Put every place back
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
