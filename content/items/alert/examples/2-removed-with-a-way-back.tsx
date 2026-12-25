"use client";

import { useRef, useState } from "react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Removed, with a way back";
export const flush = true;

const START = [
  { id: "fern", name: "Boston fern", when: "Every 3 days" },
  { id: "fig", name: "Fiddle-leaf fig", when: "Sundays" },
  { id: "aloe", name: "Aloe", when: "Every 3 weeks" },
  { id: "basil", name: "Basil on the sill", when: "Every morning" },
];
type Plant = (typeof START)[number];

export default function RemovedWithAWayBackExample() {
  const [plants, setPlants] = useState(START);
  const [removed, setRemoved] = useState<{ plant: Plant; at: number; turn: number } | null>(null);
  const turn = useRef(0);
  const list = useRef<HTMLUListElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // After the list has changed, land on a row that is still there, or on the heading when none is.
  const focusRow = (at: number) =>
    requestAnimationFrame(() => {
      const rows = list.current?.querySelectorAll("button") ?? [];
      (rows[Math.min(at, rows.length - 1)] ?? heading.current)?.focus();
    });

  const remove = (plant: Plant, at: number) => {
    setPlants(plants.filter((p) => p.id !== plant.id));
    turn.current += 1;
    setRemoved({ plant, at, turn: turn.current });
    focusRow(at);
  };
  const undo = () => {
    if (!removed) return;
    setPlants(plants.toSpliced(removed.at, 0, removed.plant));
    setRemoved(null);
    focusRow(removed.at);
  };

  return (
    <div className="mx-auto w-full max-w-md p-3 sm:py-8">
      <h3 ref={heading} tabIndex={-1} className="text-[15px] font-semibold tracking-tight outline-none">
        Watering reminders
      </h3>
      {plants.length ? (
        <ul ref={list} className="mt-3 divide-y rounded-2xl border bg-card">
          {plants.map((p, i) => (
            <li key={p.id} className="flex items-center justify-between gap-4 py-2.5 pr-2 pl-4 text-[13.5px]">
              <span className="min-w-0">
                <span className="font-medium">{p.name}</span>
                <span className="block text-[12.5px] text-muted-foreground">{p.when}</span>
              </span>
              <Button variant="ghost" size="sm" aria-label={`Remove ${p.name}`} onClick={() => remove(p, i)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-2xl border border-dashed px-4 py-6 text-center text-[13.5px] text-muted-foreground">No plants to water.</p>
      )}
      {removed && (
        // A dismissed alert stays hidden, so each removal gets an alert of its own through the key.
        <Alert
          key={removed.turn}
          tone="neutral"
          className="mt-3"
          title={`${removed.plant.name} removed`}
          action={{ label: "Undo", onClick: undo }}
          onDismiss={() => {
            setRemoved(null);
            focusRow(removed.at);
          }}
        >
          You will get no more reminders for it.
        </Alert>
      )}
    </div>
  );
}
