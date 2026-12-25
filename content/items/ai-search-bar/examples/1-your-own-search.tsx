"use client";

import { useRef, useState } from "react";
import { BookOpen, Truck, LifeBuoy } from "lucide-react";
import { AiSearchBar, type AiSearchAnswerRequest } from "@/components/ui/some-uiux/ai-search-bar/ai-search-bar";
import { SAMPLE_RECENT, searchSamples, streamDemoAnswer } from "@/components/ui/some-uiux/ai-search-bar/ai-search-bar-utils";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own search";

/** A search that answers after a short network-like delay and stops when aborted. */
function slowSearch(query: string, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<ReturnType<typeof searchSamples>>();
  const timer = setTimeout(() => resolve(searchSamples(query)), 280);
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    reject(signal.reason);
  });
  return promise;
}

export default function YourOwnSearchExample() {
  const [failNext, setFailNext] = useState(false);
  const [opened, setOpened] = useState("nothing yet");
  const [asked, setAsked] = useState(0);
  // Read by the answer call, so flipping the switch never restarts an answer already running.
  const failRef = useRef(false);
  const setFail = (on: boolean) => {
    failRef.current = on;
    setFailNext(on);
  };
  const answer = (request: AiSearchAnswerRequest) => {
    if (failRef.current) {
      setFail(false);
      return Promise.reject(new Error("The assistant is over capacity. Try again in a moment."));
    }
    return streamDemoAnswer(request);
  };
  return (
    <div className="mx-auto w-full max-w-[640px] space-y-3">
      <AiSearchBar
        search={slowSearch}
        answer={answer}
        groups={[
          { id: "help", label: "Help center", icon: <BookOpen />, origin: "Docs site" },
          { id: "shipments", label: "Shipments", icon: <Truck />, origin: "Live orders" },
          { id: "tickets", label: "Tickets", icon: <LifeBuoy />, origin: "Support desk" },
        ]}
        placeholder="Search help, shipments and tickets"
        recent={SAMPLE_RECENT}
        model={{ name: "Lumen 4 Pro" }}
        suggestions={["Why is a parcel stuck at customs?", "How do I get duties refunded?"]}
        onSelect={(result) => setOpened(result.title)}
        onAsk={() => setAsked((n) => n + 1)}
      />
      <p className="text-center text-[12.5px] text-muted-foreground" aria-live="polite">
        Last opened: {opened}. Questions asked: {asked}.
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Failure">
            <Switch checked={failNext} onCheckedChange={setFail} label="Fail the next answer" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
