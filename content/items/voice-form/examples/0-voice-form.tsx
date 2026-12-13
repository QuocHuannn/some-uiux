"use client";

import { useState } from "react";
import { VoiceForm, type TranscribeInput, type VoiceFormField } from "@/components/ui/some-uiux/voice-form/voice-form";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Voice Form";
export const flush = true;

const FIELDS: VoiceFormField[] = [
  { name: "firstName", label: "First name", autoComplete: "given-name", required: true, minLength: 2 },
  { name: "lastName", label: "Last name", autoComplete: "family-name", required: true, minLength: 2 },
  { name: "email", label: "Work email", placeholder: "name@company.com", type: "email", autoComplete: "email", required: true },
  { name: "company", label: "Company", autoComplete: "organization" },
];

type Result = "fill" | "nothing" | "fail";
function wait(ms: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
}

export default function VoiceFormExample() {
  const [source, setSource] = useState<"simulated" | "microphone">("simulated");
  const [result, setResult] = useState<Result>("fill");

  // In an app: send input.audio to your speech-to-text, then pull the fields out of the text (a model, a parser).
  const transcribe = async ({ durationMs }: TranscribeInput) => {
    await wait(Math.min(1600, 700 + durationMs / 10));
    if (result === "fail") throw new Error("Transcription failed");
    if (result === "nothing") return {};
    return { firstName: "Maya", lastName: "Okafor", email: "maya@harborlane.studio", company: "Harbor Lane" };
  };

  return (
    <>
      <div className="mx-auto w-full max-w-xl px-4 py-10 sm:px-8">
        <VoiceForm
          key={source}
          title="Book a demo"
          description="Press Voice fill and say who you are, for example: “I'm Maya Okafor from Harbor Lane, my email is maya at harborlane dot studio.”"
          fields={FIELDS}
          source={source}
          transcribe={transcribe}
          onSubmit={() => wait(800)}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Source">
            <SegmentedControl
              aria-label="Source"
              size="sm"
              value={source}
              onValueChange={(v) => setSource(v as "simulated" | "microphone")}
              options={[
                { value: "simulated", label: "Simulated voice" },
                { value: "microphone", label: "My microphone" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Result">
            <SegmentedControl
              aria-label="Result"
              size="sm"
              value={result}
              onValueChange={(v) => setResult(v as Result)}
              options={[
                { value: "fill", label: "Fills fields" },
                { value: "nothing", label: "Hears nothing" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
