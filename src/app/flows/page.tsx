import type { Metadata } from "next";
import Link from "next/link";
import { InstallCommand } from "@/components/landing/install-command";
import { CONTAINER, FOCUS } from "@/components/landing/section";
import { cn } from "@/lib/some-uiux/utils";
import { HeroPlayer } from "./_components/hero-player";
import { Sheet } from "./_components/sheet";
import { listFlows } from "./_lib/data";

export const metadata: Metadata = {
  title: "Flows",
  description: "Whole user journeys built from the kit's blocks: every screen, every state and a phone layout, added with one command.",
  alternates: { canonical: "/flows" },
};

const EYEBROW = "font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase";
const BUTTON = cn("inline-flex h-10 items-center gap-2 rounded-[10px] px-4 text-[14px] font-medium transition-[background-color,color] duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-11", FOCUS);

const ASK = [
  { name: "Connect once", text: "Add the registry to components.json and run the shadcn MCP server for your agent.", code: "npx shadcn@latest mcp init --client claude" },
  { name: "Ask in your words", text: "“Let people book an intro call with us from the pricing page, phone first.” The agent finds the flow by its title, blocks and steps.", code: "search the registry for flow-" },
  { name: "Add the journey", text: "It installs every block and one file with the screens wired, then points the callbacks at your API.", code: "npx shadcn@latest add …/r/flow-<slug>.json" },
];

/** /flows: the sheet of journeys. A hero that plays one flow frame by frame, then every flow as a filterable row. */
export default async function FlowsPage() {
  const flows = await listFlows();
  const lead = flows[0];

  return (
    <>
      <section aria-labelledby="flows-title" className={cn(CONTAINER, "flex flex-col gap-10 pt-10 pb-16 sm:pt-16 sm:pb-24")}>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
          <div className="flex min-w-0 flex-col gap-5">
            <p className={EYEBROW}>
              Flows / {flows.length} journeys on the sheet
            </p>
            <h1 id="flows-title" className="text-[clamp(2.6rem,7vw,5.4rem)] leading-[0.92] font-semibold tracking-[-0.045em] text-balance">
              Whole journeys,
              <br />
              <span className="relative inline-block">
                frame by frame.
                <svg aria-hidden="true" viewBox="0 0 300 40" preserveAspectRatio="none" className="absolute -bottom-2 left-[38%] h-[0.38em] w-[62%] text-[color:var(--flow-mark)]">
                  <path d="M3 30 C 60 12, 150 6, 297 18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <p className="text-[15px] leading-6 text-muted-foreground text-pretty">
              Screens from the kit strung into journeys you can run: every state and a phone layout, added with one command as their blocks plus one file that wires them to your callbacks.
            </p>
            {lead && <InstallCommand command={lead.install} className="min-w-0" />}
          </div>
        </div>
        {lead && <HeroPlayer flow={lead} />}
      </section>

      <section aria-labelledby="sheet-title" className={cn(CONTAINER, "flex scroll-mt-16 flex-col gap-8 pb-20 sm:pb-28")} id="sheet">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
          <div className="flex flex-col gap-3">
            <p className={EYEBROW}>The sheet / 02</p>
            <h2 id="sheet-title" className="text-[clamp(1.9rem,4vw,3rem)] leading-none font-semibold tracking-[-0.035em]">
              {flows.length === 1 ? "One journey" : `${flows.length} journeys`}, one sheet.
            </h2>
          </div>
          <p className="text-[14.5px] leading-6 text-muted-foreground text-pretty">
            Each row runs from the first screen to done. Open a frame to start the flow there.
          </p>
        </div>
        <Sheet flows={flows} />
      </section>

      <section aria-labelledby="ask-title" className="border-y bg-muted/30">
        <div className={cn(CONTAINER, "grid gap-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-16")}>
          <div className="flex flex-col gap-4">
            <p className={EYEBROW}>Ask your agent / 03</p>
            <h2 id="ask-title" className="text-[clamp(1.9rem,4vw,3rem)] leading-none font-semibold tracking-[-0.035em]">
              Or ask your agent for one.
            </h2>
            <p className="max-w-[46ch] text-[14.5px] leading-6 text-muted-foreground">
              Flows are registry items like everything else, so an agent with the shadcn MCP server finds them, reads their docs and installs the blocks.{" "}
              <Link href="/docs/ai-and-mcp" className="font-medium text-foreground underline decoration-foreground/25 underline-offset-[3px] hover:decoration-foreground">
                AI and MCP
              </Link>
            </p>
          </div>
          <ol className="flex flex-col gap-3">
            {ASK.map((a, i) => (
              <li key={a.name} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 rounded-[16px] border bg-card p-4">
                <span aria-hidden="true" className="font-mono text-[12px] text-muted-foreground tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h3 className="text-[15px] font-semibold">{a.name}</h3>
                  <p className="text-[13.5px] leading-5 text-muted-foreground">{a.text}</p>
                  <code className="mt-1 w-fit max-w-full truncate rounded-[8px] bg-muted px-2 py-1 font-mono text-[12px]">{a.code}</code>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="end-title" className={cn(CONTAINER, "flex flex-col gap-6 py-20 sm:py-28")}>
        <p className={EYEBROW}>End of the sheet / 04</p>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="end-title" className="text-[clamp(2.2rem,6vw,4.4rem)] leading-[0.95] font-semibold tracking-[-0.04em]">
            Pick a frame.
            <br />
            <span className="text-muted-foreground">Ship the journey.</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <a href="#sheet" className={cn(BUTTON, "bg-foreground text-background hover:bg-foreground/85")}>
              Browse the sheet
            </a>
            <Link href="/docs/group/flows" className={cn(BUTTON, "border bg-card hover:bg-muted")}>
              Read the flow docs
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
