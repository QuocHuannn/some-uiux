import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "package-info",
  title: "Package Info",
  description: "A dependency an agent added, removed or upgraded: the name, the version change with its semver level in words, licence, size, a known advisory, release notes and its own dependencies. PackageUpdates lists a batch of changes, major ones first.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Show a dependency the agent changed", "Review a batch of upgrades before installing", "Flag a breaking or vulnerable version", "Undo an upgrade"],
  examples: [
    { title: "Package Info", controls: [], registry: ["package-info"] },
    { title: "A batch of updates", controls: [], registry: ["package-info"] },
  ],
  registry: ["package-info"],
  props: [
    {
      title: "PackageInfo",
      rows: [
        { name: "name", type: "string", description: "Package name, in mono. With href it links to the package page." },
        { name: "version / nextVersion", type: "string", description: "From and to. Only nextVersion means added, only version means removed. Ranges such as ^2.4.1 are fine." },
        { name: "change", type: "\"major\" | \"minor\" | \"patch\" | \"prerelease\" | \"added\" | \"removed\" | \"none\"", default: "from the versions", description: "The badge. Worked out by `semverChange(from, to)`; below 1.0 a minor bump counts as major, as npm treats it." },
        { name: "description / license / size / dev", type: "string / string / number | string / boolean", description: "A line of facts under the name. A number size is formatted (12.4 kB)." },
        { name: "advisory", type: "{ severity, title, href? }", description: "A known vulnerability, with its severity in words and a shield icon." },
        { name: "notes", type: "ReactNode", description: "Release notes, a breaking change, or why the agent made the change." },
        { name: "dependencies / defaultOpen", type: "{ name, version? }[] / boolean", default: "[] / false", description: "Its own dependencies, behind a fold." },
        { name: "actions", type: "ReactNode", description: "Buttons at the top right, such as Undo." },
      ],
    },
    {
      title: "PackageUpdates",
      rows: [
        { name: "packages", type: "PackageData[]", description: "The same fields as PackageInfo. A row with a description, notes or an advisory opens to show them." },
        { name: "title", type: "string", default: "\"Dependencies\"", description: "Heading; the summary under it counts each level (\"1 major · 2 minor · 1 patch\")." },
        { name: "sort", type: "boolean", default: "true", description: "Major first, then pre-release, minor, patch, added, removed." },
        { name: "actions", type: "ReactNode", description: "Header buttons, such as Install." },
      ],
    },
  ],
  handles: [
    "Works out the semver level from two versions or ranges and shows it as a word on a tint: Major, Minor, Patch, Pre-release, Added, Removed.",
    "Prints the change as old → new in mono, with the old version dimmed and \"to\" read out, and strikes through a removed version.",
    "Lists licence, size and devDependency in one line, and a known advisory with its severity and a link.",
    "Folds the package's own dependencies into two columns on wide cards.",
    "Sums up a batch by level and sorts major changes first, with rows that open to notes and advisories.",
  ],
  states: [{ state: "Row or dependencies open", moves: "Folds by height", timing: "base; instant with reduced motion" }],
  worksWith: [
    { slug: "agent-terminal", title: "Agent Terminal", note: "The install command and its output." },
    { slug: "commit-card", title: "Commit Card", note: "The commit that changed the lockfile." },
  ],
  notes: [],
  whenToUse: ["A dependency change an agent proposes or made, where the reader checks the risk before installing or merging."],
  whenNotToUse: ["A changed file's contents, such as package.json itself: use [Diff](/docs/diff)."],
};

export default meta;
