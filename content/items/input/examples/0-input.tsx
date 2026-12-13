"use client";

import { useState } from "react";
import { Field, Input, InputGroup, Textarea } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Input";

const Search = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3 3" />
  </svg>
);

export default function InputExample() {
  const [notes, setNotes] = useState("Summarise yesterday's runs and flag anything that failed twice.");
  const [role, setRole] = useState("editor");

  return (
    <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <Input size="sm" placeholder="Small, 28px" aria-label="Small" />
          <Input size="md" placeholder="Medium, 32px" aria-label="Medium" />
          <Input size="md" placeholder="Large, 36px" aria-label="Large" />
          <Input className="mt-1" icon={<Search />} shortcut="⌘K" placeholder="Search runs..." aria-label="Search runs" />
        </div>
        <Field className="mt-[58px]" id="invite" label="Invite by email" hint="They get access to this workspace.">
          <InputGroup>
            <Input id="invite" type="email" size="md" placeholder="name@acme.com" />
            <span className="w-28 flex-none">
              <Select
                size="md"
                aria-label="Role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                options={[
                  { value: "viewer", label: "Viewer" },
                  { value: "editor", label: "Editor" },
                  { value: "admin", label: "Admin" },
                ]}
              />
            </span>
            <Button variant="secondary" size="md">
              Invite
            </Button>
          </InputGroup>
        </Field>
      </div>
      <div className="flex flex-col gap-4">
        <Field id="website" label="Website" optional>
          <Input id="website" size="md" prefix="https://" placeholder="acme.com" />
        </Field>
        <Field id="budget" label="Monthly budget" required tooltip="Runs pause when the month's spend reaches this.">
          <Input id="budget" size="md" inputMode="numeric" defaultValue="250" suffix="USD" />
        </Field>
        <Field id="api-key" label="API key" error="This key has expired.">
          <Input id="api-key" size="md" type="password" invalid defaultValue="sk-live-4f8a2c91" />
        </Field>
        <Field className="mt-1" id="instructions" label="Instructions">
          <Textarea id="instructions" autoGrow maxLength={120} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
    </div>
  );
}
