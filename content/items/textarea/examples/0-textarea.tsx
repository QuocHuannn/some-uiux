"use client";

import { Textarea } from "@/components/ui/some-uiux/textarea";

export const title = "Textarea";
export const flush = true;

function Labelled({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-[12.5px] text-muted-foreground">{hint}</p>}
      {error && <p className="text-[12.5px] text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

export default function TextareaExample() {
  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-col gap-[22px] px-4 py-10">
      <Labelled id="ta-task" label="Task for the agent" hint="Grows with your text, up to 8 rows.">
        <Textarea
          id="ta-task"
          autosize
          minRows={2}
          maxRows={8}
          count="words"
          defaultValue="Ask the researcher to compare the three pricing pages and list what changed since March."
        />
      </Labelled>
      <Labelled id="ta-note" label="Release note" hint="A hard limit: the browser stops you at 140.">
        <Textarea id="ta-note" maxLength={140} remaining defaultValue="Fixes the retry loop that kept a failed sync running overnight." />
      </Labelled>
      <Labelled id="ta-commit" label="Commit message" error="Shorten it to 72 characters or fewer.">
        <Textarea id="ta-commit" minRows={2} limit={72} defaultValue="Retry failed sync requests with exponential backoff and a ceiling of five attempts" />
      </Labelled>
    </div>
  );
}
