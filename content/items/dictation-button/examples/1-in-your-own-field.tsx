"use client";

import { useId, useMemo, useRef, useState } from "react";
import { DictationButton, scriptedSpeechSource, type DictationTranscript } from "@/components/ui/some-uiux/dictation-button/dictation-button";
import { FIELD_PHRASES } from "./demo-phrases";

export const title = "In your own field";

export default function InYourOwnFieldExample() {
  const id = useId();
  const [notes, setNotes] = useState("");
  const [heard, setHeard] = useState<DictationTranscript>({ settled: "", guess: "" });
  const field = useRef<HTMLTextAreaElement>(null);
  const source = useMemo(() => scriptedSpeechSource({ phrases: FIELD_PHRASES }), []);
  const echo = `${heard.settled} ${heard.guess}`.trim();

  return (
    <div className="mx-auto w-full max-w-[460px]">
      <label htmlFor={id} className="text-[13px] font-medium">
        Notes for the courier
      </label>
      <div className="mt-1.5 flex items-start gap-1 rounded-[12px] bg-card p-1.5 pl-3 shadow-[0_0_0_1px_var(--border)] focus-within:shadow-[0_0_0_1px_var(--ring)]">
        <textarea ref={field} id={id} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Gate code, where to leave it…" className="min-h-[72px] flex-1 resize-none bg-transparent py-1.5 text-[14px] leading-6 outline-none placeholder:text-muted-foreground" />
        <DictationButton
          source={source}
          label="Speak the notes"
          returnFocus={() => field.current}
          onWords={setHeard}
          onInsert={(words) => {
            setNotes((t) => (t.trim() ? `${t.trim()} ${words}` : words));
            setHeard({ settled: "", guess: "" });
          }}
          onDiscard={() => setHeard({ settled: "", guess: "" })}
        />
      </div>
      <p className="mt-1.5 min-h-5 text-[12px] leading-5 text-muted-foreground" aria-hidden="true">
        {echo ? (
          <>
            Hearing: <span className="text-foreground">{heard.settled}</span> {heard.guess}
          </>
        ) : (
          "Scripted demo: no microphone is used."
        )}
      </p>
    </div>
  );
}
