"use client";

import { useEffect, useState } from "react";
import { FileResult } from "@/components/ui/some-uiux/file-result/file-result";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "File Result";
export const flush = true;

export default function FileResultExample() {
  const [run, setRun] = useState(0);
  const [progress, setProgress] = useState(0.35);
  const [csv, setCsv] = useState<"error" | "generating" | "ready">("error");
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (run === 0) return;
    const t = setInterval(() => setProgress((p) => Math.min(1, p + 0.1)), 350);
    return () => clearInterval(t);
  }, [run]);

  useEffect(() => {
    if (csv !== "generating") return;
    const t = setTimeout(() => setCsv("ready"), 1400);
    return () => clearTimeout(t);
  }, [csv]);

  const open = (name: string) => () => setNote(`Demo: this would open ${name}.`);
  const download = (name: string) => () => setNote(`Demo: this would download ${name}.`);
  const deckDone = run > 0 && progress >= 1;

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[520px] flex-col gap-2.5">
        <FileResult name="Harborview Logistics, account brief.pdf" size={212_000} meta="3 pages" location="Documents" onOpen={open("the brief")} onDownload={download("the brief")} />
        <FileResult name="Late payments, December.xlsx" size={51_400} meta="9 rows" onOpen={open("the sheet")} onDownload={download("the sheet")} />
        <FileResult
          name="Partner review 2027.pptx"
          size={deckDone ? 2_480_000 : undefined}
          meta={deckDone ? "14 slides" : undefined}
          status={deckDone ? "ready" : "generating"}
          progress={progress}
          progressLabel="Building 14 slides"
          onOpen={open("the deck")}
          onDownload={download("the deck")}
        />
        <FileResult
          name="Q4 refunds.csv"
          size={csv === "ready" ? 8_900 : undefined}
          meta={csv === "ready" ? "212 rows" : undefined}
          status={csv}
          error="The export took too long"
          onRetry={() => setCsv("generating")}
          onOpen={open("the export")}
          onDownload={download("the export")}
        />
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRun((r) => r + 1);
              setProgress(0);
              setCsv("error");
              setNote(null);
            }}
          >
            Build the deck again
          </Button>
          <p role="status" className="text-[12.5px] text-muted-foreground">
            {note}
          </p>
        </div>
      </div>
    </div>
  );
}
