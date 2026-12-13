"use client";

import { useEffect, useRef, useState } from "react";
import { WebPreview } from "@/components/ui/some-uiux/web-preview/web-preview";
import { Button } from "@/components/ui/some-uiux/button";
import { demoPage } from "../demo-site";

export const title = "Starting the dev server";

export default function StartingExample() {
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const start = () => {
    setReady(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setReady(true), 1800);
  };
  useEffect(() => {
    timer.current = setTimeout(() => setReady(true), 1800);
    return () => clearTimeout(timer.current);
  }, []);
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={start}>
          Restart server
        </Button>
      </div>
      <WebPreview
        defaultUrl="localhost:5173/shop"
        defaultDevice="phone"
        height={360}
        srcDoc={ready ? demoPage("/shop") : "<!doctype html><html lang=\"en\"><head><title>Waiting</title></head><body></body></html>"}
        overlay={ready ? undefined : <span aria-live="polite">Starting the dev server…</span>}
      />
    </div>
  );
}
