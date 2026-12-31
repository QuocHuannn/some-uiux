"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SentenceConfirm } from "@/components/ui/some-uiux/sentence-confirm/sentence-confirm";

export const title = "Over a list";
export const flush = true;

const FILES = [
  { id: "a", name: "Interview with the beekeeper", meta: "48 min, 9 May" },
  { id: "b", name: "Rain on the tin roof", meta: "12 min, 2 May", locked: true },
  { id: "c", name: "Choir, second take", meta: "31 min, 26 April" },
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const BIN = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.500 4.500h11M6 4.500V3h4v1.500M4 4.500l.6 8.500h6.800l.6-8.500M6.700 7v3.500M9.300 7v3.500" />
  </svg>
);

export default function OverAList() {
  const [files, setFiles] = useState(FILES);
  const [asking, setAsking] = useState<(typeof FILES)[number] | null>(null);
  const [open, setOpen] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const removed = useRef(false);
  // The row that had the focus is gone: the list takes it once the dialog is closed.
  useEffect(() => {
    if (open || !removed.current) return;
    removed.current = false;
    (list.current?.querySelector<HTMLElement>("button") ?? list.current)?.focus({ preventScroll: true });
  }, [open]);

  return (
    <div className="mx-auto min-h-[300px] w-full max-w-lg px-3 py-8">
      <div className="mb-3 flex min-h-8 items-center justify-between">
        <h3 className="text-[15px] font-semibold">Recordings</h3>
        {files.length < FILES.length && (
          <Button variant="ghost" size="sm" onClick={() => setFiles(FILES)}>
            Bring them back
          </Button>
        )}
      </div>
      <ul ref={list} tabIndex={-1} className="divide-y rounded-2xl border bg-card outline-none">
        {files.map((f) => (
          <li key={f.id} className="flex items-center gap-3 py-2.5 ps-4 pe-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-medium">{f.name}</p>
              <p className="text-[13px] text-muted-foreground">
                {f.meta}
                {f.locked && ", in use"}
              </p>
            </div>
            <Button
              variant="ghost"
              icon={BIN}
              aria-label={`Delete ${f.name}`}
              onClick={() => {
                setAsking(f);
                setOpen(true);
              }}
            />
          </li>
        ))}
        {files.length === 0 && <li className="px-4 py-8 text-center text-[14px] text-muted-foreground">Nothing recorded yet.</li>}
      </ul>
      <SentenceConfirm
        open={open}
        onOpenChange={setOpen}
        verb="Delete"
        object={asking?.name ?? ""}
        done="Deleted"
        description="The recording and its transcript go for good."
        labels={{ working: "Deleting…" }}
        onConfirm={async () => {
          await wait(900);
          if (asking?.locked) throw new Error("It is open in the editor. Close it there and try again.");
          setFiles((all) => all.filter((f) => f.id !== asking?.id));
          removed.current = true;
        }}
      />
    </div>
  );
}
