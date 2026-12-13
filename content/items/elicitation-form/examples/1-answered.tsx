"use client";

import { ElicitationForm, type ElicitationSchema } from "@/components/ui/some-uiux/elicitation-form/elicitation-form";

export const title = "Long lists and answered requests";

const REGION: ElicitationSchema = {
  properties: {
    region: {
      type: "string",
      title: "Data region",
      description: "Where the new workspace keeps its files and logs.",
      enum: ["eu-west", "eu-central", "us-east", "us-west", "ap-south", "ap-east"],
      enumNames: ["Europe West", "Europe Central", "US East", "US West", "Asia Pacific South", "Asia Pacific East"],
    },
    seats: { type: "integer", title: "Seats", minimum: 1, maximum: 500, default: 12 },
    site: { type: "string", title: "Team site", format: "uri" },
  },
  required: ["region"],
};

const BUDGET: ElicitationSchema = {
  properties: {
    cap: { type: "number", title: "Monthly cap (USD)", minimum: 10 },
    alerts: { type: "boolean", title: "Email me at 80%" },
  },
  required: ["cap"],
};

export default function AnsweredExample() {
  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-4 py-4">
      <ElicitationForm server={{ name: "Workspace Admin" }} message="Pick where the workspace for Northwind Labs should live. It cannot move later." schema={REGION} onAccept={() => {}} onDecline={() => {}} />
      <ElicitationForm server={{ name: "Spend Guard" }} message="Set a monthly cap for the research agents." schema={BUDGET} defaultStatus="accepted" sentValues={{ cap: 250, alerts: true }} />
      <ElicitationForm server={{ name: "Calendar Sync" }} message="Share your working hours so meetings land inside them." schema={{ properties: { start: { type: "string", title: "Day starts" } } }} defaultStatus="declined" />
    </div>
  );
}
