"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { ResponsiveDialog, type ResponsiveDialogMode } from "@/components/ui/some-uiux/responsive-dialog/responsive-dialog";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Responsive Dialog";
export const flush = true;

const SCOPES = [
  { value: "read", label: "Read" },
  { value: "write", label: "Read and write" },
  { value: "admin", label: "Admin" },
];

export default function ResponsiveDialogExample() {
  const [mode, setMode] = useState<"auto" | ResponsiveDialogMode>("auto");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [scope, setScope] = useState("read");
  const [error, setError] = useState("");
  const [created, setCreated] = useState<string[]>([]);
  const id = useId();

  const create = (close: () => void) => {
    if (!name.trim()) {
      setError("Give the key a name");
      return;
    }
    setCreated((c) => [`${name.trim()} (${SCOPES.find((s) => s.value === scope)?.label.toLowerCase()})`, ...c]);
    setName("");
    setScope("read");
    setError("");
    close();
  };

  return (
    <div className="mx-auto grid w-full max-w-[460px] justify-items-center gap-4 px-4 py-12 text-center">
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        mode={mode}
        title="New API key"
        description="Keys act as the workspace. You can revoke one at any time."
        trigger={<Button>New API key</Button>}
        footer={(close, m) => (
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={() => create(close)}>{m === "drawer" ? "Create key" : "Create"}</Button>
          </>
        )}
      >
        <form
          className="grid gap-4 pb-2"
          onSubmit={(e) => {
            e.preventDefault();
            create(() => setOpen(false));
          }}
        >
          <Field id={`${id}-name`} label="Name" required error={error || undefined} hint={error ? undefined : "Shown in the audit log, e.g. CI deploys"}>
            <Input
              id={`${id}-name`}
              data-autofocus=""
              value={name}
              placeholder="CI deploys"
              autoComplete="off"
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
            />
          </Field>
          <div className="grid gap-1.5">
            <span aria-hidden="true" className="text-[13px] font-medium">
              Access
            </span>
            <SegmentedControl aria-label="Access" value={scope} onValueChange={setScope} options={SCOPES} className="w-full" />
          </div>
        </form>
      </ResponsiveDialog>

      <p className="text-[12.5px] text-muted-foreground">
        A dialog on wide screens, a drawer under 640px. Resize the window with it open: what you typed stays.
      </p>
      {created.length > 0 && (
        <ul aria-label="Created keys" className="grid w-full gap-1 rounded-xl border bg-card p-2 text-left text-[13px]">
          {created.map((k, i) => (
            <li key={`${k}-${i}`} className="truncate px-2 py-1">
              {k}
            </li>
          ))}
        </ul>
      )}

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as "auto" | ResponsiveDialogMode)}
              options={[
                { value: "auto", label: "Auto" },
                { value: "dialog", label: "Dialog" },
                { value: "drawer", label: "Drawer" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
