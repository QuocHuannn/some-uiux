"use client";

import { useState } from "react";
import { UndoToast, UndoToastRow, UndoToastRowAction } from "@/components/ui/some-uiux/undo-toast/undo-toast";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Undo Toast";

interface Thread {
  id: string;
  from: string;
  subject: string;
  preview: string;
  time: string;
  unread?: boolean;
}

const THREADS: Thread[] = [
  { id: "t1", from: "Ayesha Rahman", subject: "Bike rack quote for the new office", preview: "Two options attached; the steel one ships a week sooner.", time: "11:05", unread: true },
  { id: "t2", from: "Jonah Petrov", subject: "Podcast guests, round two", preview: "Added three names. Strike anyone you would rather skip.", time: "10:48", unread: true },
  { id: "t3", from: "Mei Lin Chua", subject: "Replacement keycard", preview: "Facilities can print one before lunch if you drop by.", time: "10:02" },
  { id: "t4", from: "Carlos Duarte", subject: "Help center translation pass", preview: "Portuguese is done, Spanish is about halfway.", time: "Tue" },
  { id: "t5", from: "Ifeoma Nwosu", subject: "Hackathon judging sheet", preview: "Scores out of five; a tie goes to the better demo.", time: "Mon" },
  { id: "t6", from: "Viktor Hale", subject: "Blue umbrella at reception", preview: "It waits at the front desk until Friday evening.", time: "Mon" },
];

const LONG: Thread[] = [
  {
    id: "l1",
    from: "Bartholomew Achterberg-Nakashima, community programs",
    subject: "Re: Fwd: Volunteer schedule for the spring river cleanup, with the revised route map and the parking notes",
    preview: "The new route adds a second meeting point by the old mill, so I split the volunteers into two groups and listed who brings the trailers.",
    time: "Yesterday",
    unread: true,
  },
  ...THREADS.slice(0, 2),
];

const ArchiveGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="3" width="12" height="3" rx="1" />
    <path d="M3.5 6v6a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V6M6.5 8.5h3" />
  </svg>
);
const TrashGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" />
  </svg>
);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function UndoToastExample() {
  const [rows, setRows] = useState("six");
  const [threads, setThreads] = useState<Thread[]>(THREADS);
  const [commitMode, setCommitMode] = useState("ok");
  const [undoMode, setUndoMode] = useState("instant");
  const [version, setVersion] = useState(0);

  const reset = (which: string) => {
    setRows(which);
    setThreads(which === "long" ? LONG : which === "one" ? THREADS.slice(0, 1) : THREADS);
    setVersion((v) => v + 1);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[580px] p-4 sm:p-6">
        <div className="rounded-[18px] bg-card p-2 shadow-[0_0_0_1px_var(--border)]">
          <h3 className="px-3 pt-2 pb-1 text-[14px] font-semibold tracking-[-0.01em]">Messages</h3>
          <UndoToast
            key={version}
            label="Messages"
            items={threads}
            onItemsChange={setThreads}
            getKey={(t) => t.id}
            noun={["message", "messages"]}
            onUndo={undoMode === "slow" ? () => wait(900) : undefined}
            onCommit={commitMode === "fail" ? () => wait(500).then(() => Promise.reject(new Error("offline"))) : undefined}
            style={{ paddingBottom: 76, minHeight: 200 }}
            empty={
              <div className="grid place-items-center gap-2 px-4 pt-6 text-center">
                <p className="text-[13.5px] font-medium">All caught up</p>
                <p className="text-[12.5px] text-muted-foreground">Nothing left in this view.</p>
                <button type="button" className={buttonClass("secondary", "sm")} onClick={() => reset(rows)}>
                  Bring them back
                </button>
              </div>
            }
            renderItem={(t, { remove }) => (
              <UndoToastRow
                label={`${t.from}, ${t.subject}`}
                leading={<Avatar label={t.from} shape="circle" size="md" decorative />}
                title={t.from}
                description={
                  <>
                    <span className="text-foreground">{t.subject}</span> · {t.preview}
                  </>
                }
                meta={t.time}
                unread={t.unread}
                shortcuts={{ e: () => remove("archive"), Backspace: () => remove("delete"), Delete: () => remove("delete") }}
                actions={
                  <>
                    <UndoToastRowAction label="Archive" icon={<ArchiveGlyph />} onClick={() => remove("archive")} />
                    <UndoToastRowAction label="Delete" icon={<TrashGlyph />} onClick={() => remove("delete")} />
                  </>
                }
              />
            )}
          />
        </div>
        <p className="mt-3 text-center text-[12.5px] text-muted-foreground">Clear several in a row, then get them back with Undo or the keyboard shortcut. On a focused row, E archives. Demo only: nothing is saved.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Rows">
            <SegmentedControl aria-label="Rows" size="sm" value={rows} onValueChange={reset} options={[{ value: "six", label: "Six" }, { value: "one", label: "One" }, { value: "long", label: "Long text" }]} />
          </PanelRow>
          <PanelRow label="Commit">
            <SegmentedControl aria-label="Commit" size="sm" value={commitMode} onValueChange={setCommitMode} options={[{ value: "ok", label: "Succeeds" }, { value: "fail", label: "Fails" }]} />
          </PanelRow>
          <PanelRow label="Undo">
            <SegmentedControl aria-label="Undo" size="sm" value={undoMode} onValueChange={setUndoMode} options={[{ value: "instant", label: "Instant" }, { value: "slow", label: "Slow" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
