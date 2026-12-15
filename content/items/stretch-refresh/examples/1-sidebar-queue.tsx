"use client";

import { useRef, useState } from "react";
import { StretchRefresh } from "@/components/ui/some-uiux/stretch-refresh/stretch-refresh";
import { wait } from "./demo-data";

export const title = "Sidebar queue";

interface Job {
  id: string;
  name: string;
  owner: string;
}

const FIRST: Job[] = Array.from({ length: 14 }, (_, i) => ({ id: `j${i}`, name: `Print run ${String(140 - i).padStart(3, "0")}`, owner: ["Studio A", "Studio B", "Front desk"][i % 3] }));

export default function SidebarQueueExample() {
  const [jobs, setJobs] = useState(FIRST);
  const count = useRef(141);

  return (
    <div className="mx-auto flex h-[360px] w-full max-w-[300px] flex-col">
      <StretchRefresh
        title="Print queue"
        items={jobs}
        getKey={(j) => j.id}
        refreshLabel="Refresh"
        threshold={56}
        className="flex-1"
        renderItem={(j) => (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
            <span className="truncate font-medium tabular-nums">{j.name}</span>
            <span className="flex-none text-xs text-muted-foreground">{j.owner}</span>
          </div>
        )}
        onRefresh={async () => {
          await wait(800);
          const id = count.current++;
          setJobs((prev) => [{ id: `j${id}`, name: `Print run ${id}`, owner: "Front desk" }, ...prev]);
          return "1 job added";
        }}
      />
    </div>
  );
}
