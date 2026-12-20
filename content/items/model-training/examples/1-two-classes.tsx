"use client";

import type { CSSProperties } from "react";
import { ModelTraining } from "@/components/ui/some-uiux/model-training/model-training";

export const title = "Two classes";

export default function TwoClassesExample() {
  return (
    <ModelTraining
      className="mx-auto"
      title="Spotting ripe tomatoes"
      classes={["Ripe", "Not yet"]}
      sample={{ text: "Photo 2231: deep red, soft skin", label: "Ripe" }}
      unit="photos"
      samples={4100}
      heldOut={520}
      batchSize={16}
      epochs={12}
      lossTo={0.12}
      accuracy={96.4}
      target={95}
      inputs={3}
      hidden={4}
      style={{ "--su-training-accent": "var(--color-sky-600)" } as CSSProperties}
    />
  );
}
