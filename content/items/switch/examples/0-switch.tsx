"use client";

import { Switch } from "@/components/ui/some-uiux/switch";

export const title = "Switch";
export const flush = true;

export default function SwitchExample() {
  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex flex-col gap-4">
        <Switch defaultChecked label="Notify me when an agent needs me" />
        <Switch label="Run in the background" />
        <Switch disabled label="Full access" />
      </div>
    </div>
  );
}
