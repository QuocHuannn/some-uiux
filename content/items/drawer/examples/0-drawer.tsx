"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/some-uiux/drawer";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Drawer";
export const flush = true;

const MODELS = ["Atlas 5", "Atlas Max 5", "Atlas Mini 5"];

export default function DrawerExample() {
  const [model, setModel] = useState("Atlas 5");
  return (
    <div className="flex justify-center px-4 py-10">
      <Drawer
        trigger={<Button variant="secondary">Model: {model}</Button>}
        title="Choose a model"
        description="Used for new runs in this project."
      >
        {(close) => (
          <div className="grid gap-1.5 pb-2">
            {MODELS.map((m) => (
              <Button key={m} variant={m === model ? "primary" : "secondary"} onClick={() => { setModel(m); close(); }}>{m}</Button>
            ))}
          </div>
        )}
      </Drawer>
    </div>
  );
}
