import Link from "next/link";
import { SectionHeading } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import registry from "../../../../registry.json";
import { CONTAINER, INSTALL_COMMAND, Section, TEXT_LINK, TwoTone } from "../section";
import { Atmosphere } from "./atmosphere";
import { HowStage, type HowStep } from "./how-stage";

/** The item the story installs (the one INSTALL_COMMAND adds). */
const ITEM = "agent-plan";

interface RegistryItem {
  name: string;
  registryDependencies?: string[];
  files: { path: string; target?: string }[];
}

/** Where every file of the item and its some-uiux dependencies lands in a project, as the CLI writes them. */
function installedFiles(name: string): string[] {
  const items = new Map((registry.items as RegistryItem[]).map((i) => [i.name, i]));
  const seen = new Set<string>();
  const files: string[] = [];
  const walk = (n: string) => {
    const item = items.get(n);
    if (!item || seen.has(n)) return;
    seen.add(n);
    for (const dep of item.registryDependencies ?? []) walk(dep.replace(/^.*\//, "").replace(/\.json$/, ""));
    for (const f of item.files) if (f.target) files.push(f.target);
  };
  walk(name);
  // The item's own files first: they are what the command was for.
  return [...files.filter((f) => f.includes(`/${name}/`)), ...files.filter((f) => !f.includes(`/${name}/`))];
}

/** How an item gets into a project: told as a short film, the command typing, the files landing, the component working. */
export function HowItWorksStory() {
  const files = installedFiles(ITEM);
  const steps: HowStep[] = [
    {
      title: "Add it with the shadcn CLI",
      text: "One command copies an item and the pieces it needs, from the open registry.",
    },
    {
      title: "The code is yours",
      text: `Plain files under components/ui/some-uiux and lib/some-uiux: ${files.length} for Agent Plan. No package to update or work around. Change anything.`,
    },
    {
      title: "Theme it and feed it a run",
      text: (
        <>
          Items use your shadcn/ui tokens and dark mode. Agent views read one run store, fed by your agent’s stream. See{" "}
          <Link href="/docs/installation" className={TEXT_LINK}>
            Installation
          </Link>
          .
        </>
      ),
    },
  ];
  return (
    <Section id="how" labelledBy="how-h" className="isolate">
      <Atmosphere tone="mesh" side="start" />
      <div className={CONTAINER}>
        <SectionHeading align="start" eyebrow="How it works" title={<TwoTone id="how-h" muted="Then it’s your code.">Copy it in.</TwoTone>} lead="Every item is source code in your repo, on your tokens. Here is the whole trip, from command to component." />
        <div className="mt-12 lg:mt-4">
          <HowStage command={INSTALL_COMMAND} files={files} steps={steps} />
        </div>
      </div>
    </Section>
  );
}
