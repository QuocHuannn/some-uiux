"use client";

import { useState } from "react";
import { ExportDialog, type ExportFolder } from "@/components/ui/some-uiux/export-dialog/export-dialog";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "One format, folders open";
export const flush = true;

const FOLDERS: ExportFolder[] = [
  {
    id: "projects",
    name: "Projects",
    children: [
      { id: "support-bot", name: "Support bot", files: ["Refund policy thread.md"] },
      { id: "onboarding", name: "Onboarding agent" },
    ],
  },
  { id: "transcripts", name: "Transcripts", files: ["Kickoff call.md"] },
  { id: "archive", name: "Archive", readOnly: true },
];

export default function OneFormatExample() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState("");

  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 px-4 py-10">
      <Button
        variant="secondary"
        onClick={() => {
          setSaved("");
          setOpen(true);
        }}
      >
        Save transcript
      </Button>
      <p role="status" className="min-h-4 text-center text-[12px] text-muted-foreground">
        {saved}
      </p>
      <ExportDialog
        open={open}
        onOpenChange={setOpen}
        title="Save transcript"
        defaultName="Refund policy thread"
        formats={[{ value: "md", label: "Markdown", extension: "md", description: "Messages, tool calls and citations as Markdown." }]}
        folders={FOLDERS}
        defaultFolder="support-bot"
        defaultBrowsing
        submitLabel="Save"
        onExport={(req) => setSaved(`${req.replaces ? "Replaced" : "Saved"} ${req.fileName} in ${req.folder.path.join(" / ")}.`)}
      />
    </div>
  );
}
