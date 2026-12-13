"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { DescriptionList } from "@/components/ui/some-uiux/description-list/description-list";

export const title = "Edit in place";

const url = (v: string) => (v === "" || /^https:\/\/[^\s/]+\.[^\s]+$/.test(v) ? null : "Use an https:// address");

export default function EditInPlaceExample() {
  const [name, setName] = useState("Support triage");
  const [purpose, setPurpose] = useState("Labels new tickets, drafts replies to how-to questions and escalates bugs to on-call.");
  const [webhook, setWebhook] = useState("");
  const [owner, setOwner] = useState("Priya Nair");

  return (
    <div className="mx-auto w-full max-w-[640px]">
      <DescriptionList
        title="Agent settings"
        variant="divided"
        items={[
          { label: "Name", edit: { value: name, onSave: setName, required: true } },
          { label: "Purpose", edit: { value: purpose, onSave: setPurpose, multiline: true } },
          {
            label: "Owner",
            value: owner,
            hint: "Gets failure alerts and approves new tools",
            action: (
              <Button variant="quiet" size="sm" aria-label="Change owner" onClick={() => setOwner(owner === "Priya Nair" ? "Ivo Brandt" : "Priya Nair")}>
                Change
              </Button>
            ),
          },
          { label: "Webhook URL", edit: { value: webhook, onSave: setWebhook, validate: url, placeholder: "Add a URL" }, mono: !!webhook },
          { label: "Agent ID", value: "agt_7Q2M9X4KD1", mono: true, copy: true },
          { label: "Signing secret", value: "sig_••••••••3f9a", mono: true, copy: "sig_demo_only_not_a_real_secret_3f9a", hint: "Copy gives the full secret" },
        ]}
      />
    </div>
  );
}
