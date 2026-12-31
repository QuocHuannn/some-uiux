"use client";

import { useEffect, useRef, useState } from "react";
import { AlignSearch, type AlignSearchOption } from "@/components/ui/some-uiux/align-search/align-search";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Results from a server";

const PEOPLE = ["Amara Lindqvist", "Linh Đặng", "Tomás Belinda", "Celine Okafor", "Rosalind Mercer", "Matteo Collins", "Ngọc Linh Phạm", "Elin Sørensen", "Belinda Achterberg", "Noor Halima", "Joaquín Iglesias", "Wilhelmina van der Linden-Oosterhout"];
const ROOMS = ["Ward 3", "Lab", "Ward 1", "Office 12", "Theatre 2", "Lab", "Ward 3", "Office 4", "Ward 2", "Kitchen", "Theatre 1", "Office 9"];
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/đ/g, "d");
const find = (q: string): AlignSearchOption[] => PEOPLE.map((label, i) => ({ id: label, label, detail: ROOMS[i], disabled: label === "Noor Halima" })).filter((o) => fold(o.label).includes(fold(q.trim())));

export default function ResultsFromAServerExample() {
  const [query, setQuery] = useState("lin");
  const [found, setFound] = useState<AlignSearchOption[]>(() => find("lin"));
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");
  const [server, setServer] = useState("answers");
  const says = useRef("answers");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const ask = (q: string) => {
    setQuery(q);
    setState("loading");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (says.current === "down") return setState("failed");
      setFound(find(q));
      setState("idle");
    }, 450);
  };
  return (
    <>
      <div className="mx-auto min-h-[330px] w-full max-w-md">
        <AlignSearch label="Colleague" options={found} filter={false} query={query} onQueryChange={ask} loading={state === "loading"} error={state === "failed" ? "The directory is not answering. Type again to retry." : undefined} limit={5} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Directory">
            <SegmentedControl
              size="sm"
              aria-label="Directory"
              value={server}
              onValueChange={(v) => {
                setServer(v);
                says.current = v;
                ask(query);
              }}
              options={[
                { value: "answers", label: "Answers" },
                { value: "down", label: "Is down" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
