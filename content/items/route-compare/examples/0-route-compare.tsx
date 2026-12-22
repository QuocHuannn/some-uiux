"use client";

import { useState } from "react";
import { RouteCompare } from "@/components/ui/some-uiux/route-compare/route-compare";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Route Compare";

export default function RouteCompareExample() {
  const [current, setCurrent] = useState("balanced");
  const [fails, setFails] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[600px] py-4">
      <RouteCompare
        title="Model routing"
        targets={[
          { id: "large", label: "Large", detail: "Long reasoning" },
          { id: "medium", label: "Medium", detail: "Everyday answers" },
          { id: "small", label: "Small", detail: "Tagging, short replies" },
          { id: "local", label: "On our servers", detail: "Private documents" },
        ]}
        strategies={[
          { id: "thrifty", label: "Thrifty", description: "The small model answers first and hands over only what it scores under 0.7.", shares: { large: 4, medium: 18, small: 70, local: 8 }, cost: 1.86, facts: [{ label: "Typical reply", value: "0.7 s" }, { label: "Accepted answers", value: "88%" }] },
          { id: "balanced", label: "Balanced", description: "Sorted by the length and the subject of the question before any model runs.", shares: { large: 22, medium: 45, small: 25, local: 8 }, cost: 5.42, facts: [{ label: "Typical reply", value: "1.4 s" }, { label: "Accepted answers", value: "94%" }] },
          { id: "careful", label: "Careful", description: "The large model answers everything a customer reads.", shares: { large: 78, medium: 14, small: 0, local: 8 }, cost: 13.9, facts: [{ label: "Typical reply", value: "2.9 s" }, { label: "Accepted answers", value: "96%" }] },
        ]}
        current={current}
        onApply={async (id) => {
          await new Promise((r) => setTimeout(r, 900));
          if (fails) throw new Error("The gateway did not take the change. Routing stays as it was.");
          setCurrent(id);
        }}
      />
      <ExamplePanel>
        <div>
          <Button size="sm" variant="secondary" aria-pressed={fails} className={fails ? PRESSED : UNPRESSED} onClick={() => setFails(!fails)}>
            Switching fails
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
