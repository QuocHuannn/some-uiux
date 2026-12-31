"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { StepBack, StepBackButton, type StepBackScreen } from "@/components/ui/some-uiux/step-back/step-back";

export const title = "Step Back";
export const flush = true;

function Page({ name, aside, children }: { name: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="p-5 pb-10 sm:p-8 sm:pb-12">
      <header className="flex items-center gap-2">
        <StepBackButton className="-ml-2" />
        <h3 className="text-[26px] leading-none font-semibold tracking-tight sm:text-[32px]">{name}</h3>
        {aside && <div className="ml-auto text-[14px] text-muted-foreground">{aside}</div>}
      </header>
      <div className="mt-7">{children}</div>
    </div>
  );
}

const JOBS = [
  ["Water the tomatoes", "Before ten, the pump is loud"],
  ["Tie up the beans", "Twine is in the blue tin"],
  ["Turn the compost", "Second bay only"],
  ["Lock the gate", "The code changes on Friday"],
];

function Jobs() {
  const [done, setDone] = useState<string[]>(["Water the tomatoes"]);
  return (
    <ul className="divide-y border-y">
      {JOBS.map(([job, note]) => (
        <li key={job}>
          <label className="flex cursor-pointer items-center gap-4 py-4">
            <input
              type="checkbox"
              checked={done.includes(job!)}
              onChange={(e) => setDone((d) => (e.target.checked ? [...d, job!] : d.filter((x) => x !== job)))}
              className="size-5 accent-[var(--primary)]"
            />
            <span>
              <span className={cn("block text-[17px] font-medium", done.includes(job!) && "text-muted-foreground line-through")}>{job}</span>
              <span className="block text-[14px] text-muted-foreground">{note}</span>
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

const BEDS = [
  { name: "Beans", tone: "var(--chart-3)", span: "col-span-2" },
  { name: "Tomatoes", tone: "var(--chart-5)", span: "row-span-2" },
  { name: "Beetroot", tone: "var(--chart-1)", span: "" },
  { name: "Fennel", tone: "var(--chart-3)", span: "" },
  { name: "Squash", tone: "var(--chart-4)", span: "col-span-3" },
];

function Beds() {
  return (
    <div className="grid h-[22rem] grid-cols-3 grid-rows-3 gap-3">
      {BEDS.map((b) => (
        <div key={b.name} className={cn("flex items-end rounded-xl p-3 text-[15px] font-medium", b.span)} style={{ background: `color-mix(in oklab, ${b.tone} 34%, var(--card))` }}>
          {b.name}
        </div>
      ))}
    </div>
  );
}

const CROPS = [
  { name: "Squash", kg: 38, tone: "var(--chart-4)" },
  { name: "Tomatoes", kg: 31, tone: "var(--chart-5)" },
  { name: "Beans", kg: 19, tone: "var(--chart-3)" },
  { name: "Beetroot", kg: 14, tone: "var(--chart-1)" },
  { name: "Fennel", kg: 7, tone: "var(--chart-3)" },
];

function Harvest() {
  return (
    <ul className="grid gap-3">
      {CROPS.map((c) => (
        <li key={c.name} className="relative flex h-14 items-center rounded-xl text-[18px]">
          <span aria-hidden="true" className="absolute inset-y-0 start-0 rounded-xl" style={{ width: `${(c.kg / 38) * 82}%`, background: `color-mix(in oklab, ${c.tone} 46%, var(--card))` }} />
          <span className="relative px-4 font-medium">{c.name}</span>
          <span className="relative ms-auto font-semibold tabular-nums">{c.kg} kg</span>
        </li>
      ))}
    </ul>
  );
}

const ROTA = [
  ["Mon", "Noor", "Ines"],
  ["Tue", "Pavel"],
  ["Wed", "Ama", "Joon"],
  ["Thu", "Ines"],
  ["Fri", "Noor", "Pavel"],
  ["Sat", "Everyone"],
];

function Rota() {
  return (
    <dl className="grid gap-2">
      {ROTA.map(([day, ...who]) => (
        <div key={day} className="flex items-center gap-4 rounded-xl bg-muted px-4 py-3">
          <dt className="w-12 text-[17px] font-semibold">{day}</dt>
          {who.map((w) => (
            <dd key={w} className="rounded-full bg-background px-3 py-1 text-[14px]">
              {w}
            </dd>
          ))}
        </div>
      ))}
    </dl>
  );
}

const SEEDS = ["Runner bean", "Beetroot, golden", "Chard", "Fennel", "Marigold", "Pea, tall", "Radish", "Spinach", "Squash", "Sunflower", "Tomato, plum", "Turnip"];

function Seeds() {
  return (
    <ul className="divide-y border-y">
      {SEEDS.map((s, i) => (
        <li key={s} className="flex items-center gap-4 py-3.5 text-[16px]">
          <span aria-hidden="true" className="size-9 rounded-lg" style={{ background: `color-mix(in oklab, var(--chart-${[1, 3, 4, 5][i % 4]}) 46%, var(--card))` }} />
          <span className="font-medium">{s}</span>
          <span className="ml-auto text-muted-foreground tabular-nums">{((i * 7) % 4) + 2} packets</span>
        </li>
      ))}
    </ul>
  );
}

const NOTICES = [
  { text: "The north tap drips again. Ama has the washer, Pavel has the wrench.", who: "Joon", tone: "var(--chart-4)" },
  { text: "Someone is feeding the fox. Please do not feed the fox.", who: "Noor", tone: "var(--chart-5)" },
  { text: "Seed swap on the last Sunday. Bring envelopes.", who: "Ines", tone: "var(--chart-3)" },
  { text: "Spare gloves in the shed, left shelf.", who: "Pavel", tone: "var(--chart-1)" },
];

function Board() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {NOTICES.map((n) => (
        <li key={n.who} className="flex min-h-40 flex-col justify-between gap-4 rounded-xl p-4" style={{ background: `color-mix(in oklab, ${n.tone} 26%, var(--card))` }}>
          <p className="text-[18px] leading-snug font-medium text-pretty">{n.text}</p>
          <p className="text-[14px]">{n.who}</p>
        </li>
      ))}
    </ul>
  );
}

const SCREENS: StepBackScreen[] = [
  { id: "jobs", label: "Jobs", content: <Page name="Jobs" aside="Four this week"><Jobs /></Page> },
  { id: "beds", label: "Beds", content: <Page name="Beds" aside="Plot 14"><Beds /></Page> },
  { id: "harvest", label: "Harvest", content: <Page name="Harvest" aside="109 kg so far"><Harvest /></Page> },
  { id: "rota", label: "Rota", content: <Page name="Rota" aside="This week"><Rota /></Page> },
  { id: "seeds", label: "Seeds", content: <Page name="Seeds" aside="12 kinds"><Seeds /></Page> },
  { id: "board", label: "Notice board", content: <Page name="Notice board"><Board /></Page> },
];

export default function StepBackExample() {
  return (
    <div className="flex justify-center p-3 sm:p-6">
      <StepBack screens={SCREENS} defaultOpen defaultValue="beds" className="h-[34rem] w-full max-w-[900px]" />
    </div>
  );
}
