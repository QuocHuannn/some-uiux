"use client";

import { useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Combobox, type ComboboxOption } from "@/components/ui/some-uiux/combobox";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Field } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";

export const title = "Select";

const Globe = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <circle cx="8" cy="8" r="6" />
    <path d="M2 8h12M8 2c1.8 1.9 1.8 10.1 0 12M8 2c-1.8 1.9-1.8 10.1 0 12" />
  </svg>
);
const Shield = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 1.75 13 3.5v4c0 3.2-2.2 5.6-5 6.75C5.2 13.1 3 10.7 3 7.5v-4z" />
  </svg>
);
const Spark = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="#6d5bd0" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M8 1.5v13M1.5 8h13M3.4 3.4l9.2 9.2M12.6 3.4l-9.2 9.2" />
  </svg>
);

const people: ComboboxOption[] = [
  { value: "tessa", label: "Tessa Brandt", supportingText: "@tessa", avatar: <Avatar label="Tessa Brandt" size="xs" shape="circle" decorative hue="#059669" /> },
  { value: "noor", label: "Noor Haddad", supportingText: "@noor", avatar: <Avatar label="Noor Haddad" size="xs" shape="circle" decorative hue="#4f46e5" /> },
  { value: "owen", label: "Owen Takahashi", supportingText: "@owen", avatar: <Avatar label="Owen Takahashi" size="xs" shape="circle" decorative hue="#0284c7" /> },
  { value: "mira", label: "Mira Lindqvist", supportingText: "@mira", avatar: <Avatar label="Mira Lindqvist" size="xs" shape="circle" decorative hue="#d97706" /> },
];
const statuses: ComboboxOption[] = [
  { value: "queued", label: "Queued", dot: "neutral" },
  { value: "running", label: "Running", avatar: <span aria-hidden className="size-2 rounded-full bg-foreground" /> },
  { value: "finished", label: "Finished", dot: "success" },
  { value: "failed", label: "Failed", dot: "danger" },
];
const modes: ComboboxOption[] = [
  { value: "ask", label: "Ask before acting", description: "Checks with you before every action.", icon: <Shield /> },
  { value: "safe", label: "Auto-approve safe actions", description: "Reads and drafts freely.", icon: <Shield /> },
  { value: "full", label: "Full access", description: "Acts without asking.", icon: <Shield /> },
];
const models: ComboboxOption[] = [
  { value: "atlas-5", label: "Atlas 5", icon: <Spark /> },
  { value: "atlas-max-5", label: "Atlas Max 5", icon: <Spark /> },
  { value: "atlas-mini-5", label: "Atlas Mini 5", icon: <Spark /> },
];

function Section({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <p className="text-[12.5px] text-muted-foreground">{caption}</p>
      {children}
    </section>
  );
}

export default function SelectExample() {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid gap-x-8 gap-y-7 py-2 sm:grid-cols-2">
      <Section caption="Native select: forms, mobile pickers, autofill">
        <Field id="sel-region" label="Region" required hint="Pick where runs execute.">
          <Select
            id="sel-region"
            size="md"
            icon={<Globe />}
            placeholder="Choose a region"
            defaultValue=""
            options={[
              { value: "us-east", label: "US East (Virginia)" },
              { value: "eu-west", label: "EU West (Dublin)" },
              { value: "ap-south", label: "Asia Pacific (Singapore)" },
            ]}
          />
        </Field>
        <Select aria-label="Small" size="sm" options={["Small · 28px"]} />
        <Select aria-label="Medium" options={["Medium · 32px"]} />
        <Select aria-label="Large" size="lg" options={["Large · 36px"]} />
      </Section>

      <Section caption="Combobox: avatar and supporting text, searchable">
        <Field id="cb-owner" label="Owner" tooltip="Who gets notified when the run needs input.">
          <Combobox id="cb-owner" searchable options={people} defaultValue="tessa" />
        </Field>
        <Field id="cb-status" label="Status">
          <Combobox id="cb-status" options={statuses} defaultValue="running" />
        </Field>
      </Section>

      <Section caption="Combobox: icon and description, sizes">
        <Field id="cb-mode" label="Permission mode" error="Choose how much the agent may do on its own.">
          <Combobox id="cb-mode" icon={<Shield />} placeholder="Choose a mode" options={modes} invalid />
        </Field>
        <Combobox aria-label="Status, small" size="sm" options={statuses} defaultValue="finished" />
        <Combobox aria-label="Status, medium" options={statuses} defaultValue="finished" />
        <Combobox aria-label="Status, large" size="lg" options={statuses} defaultValue="finished" />
      </Section>

      <Section caption='presentation="dialog": a modal (a bottom sheet on phones)'>
        <Field id="cb-model" label="Model">
          <Combobox id="cb-model" presentation="dialog" dialogTitle="Model" options={models} defaultValue="atlas-5" />
        </Field>
        <Field id="cb-people" label="People" hint="Changes apply on Done; Escape or Cancel discards them.">
          <Combobox id="cb-people" size="md" multiple display="tags" presentation="dialog" dialogTitle="People" searchable options={people} defaultValue={["tessa"]} />
        </Field>
      </Section>

      <Section caption='presentation="auto": a dialog below 640px or on touch'>
        <Field id="cb-owner-auto" label="Owner">
          <Combobox id="cb-owner-auto" presentation="auto" searchable options={people} defaultValue="tessa" />
        </Field>
      </Section>

      <Section caption="Combobox: tags (multiple), in a dialog">
        <Field id="cb-team" label="Team" hint="Type to search; Backspace removes the last person.">
          <Combobox id="cb-team" size="md" multiple display="tags" searchable options={people} defaultValue={["noor", "owen"]} />
        </Field>
        <Button variant="secondary" className="self-start" onClick={() => setOpen(true)}>
          Edit run in a dialog
        </Button>
        <Dialog
          open={open}
          onOpenChange={setOpen}
          title="Edit run"
          description="Menus inside a dialog open above it."
          footer={<Button onClick={() => setOpen(false)}>Save</Button>}
        >
          <div className="flex flex-col gap-4">
            <Field id="dlg-model" label="Model">
              <Combobox id="dlg-model" options={models} defaultValue="atlas-5" />
            </Field>
            <Field id="dlg-team" label="Team">
              <Combobox id="dlg-team" multiple display="tags" searchable options={people} defaultValue={["noor", "owen"]} />
            </Field>
          </div>
        </Dialog>
      </Section>
    </div>
  );
}
