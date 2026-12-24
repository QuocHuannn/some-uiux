/**
 * The style kits as text for AI agents: each kit's prompt and page (/kits/md/<id>.prompt.md, /kits/md/<id>.md), all of
 * them as Markdown (/kits/md/kits.md) and as data (/kits.json). Only signed kits are in them.
 */
import type { Kit } from "@/content/kits";
import { PAGES } from "@/content/index.generated";
import { installCommand, markdownPath } from "./handoff";
import { kitFramePath, kitMarkdownPath, kitPath, kitPicturePath, kitPromptPath } from "./kit-paths";
import { FAMILY_NAMES, fontsOf, getKit, hasDemoPictures, isSigned, kitTargets, labelOf, oneOf, screenImport, shotsOf, signatureOf, signedKits, signedOn, SITE_TYPES, slotName } from "./kits";
import { SITE_NAME, SITE_URL } from "./site";

const url = (path: string) => `${SITE_URL}${path}`;
const itemMd = (slug: string) => url(markdownPath(slug));

/** What a kit's label means, in one sentence. */
export function labelText(kit: Kit): string {
  switch (labelOf(kit)) {
    case "verified":
      return `Checked by eye on ${signedOn(kit)}. Nothing in it has changed since.`;
    case "beta":
      return `Checked by eye on ${signedOn(kit)}, to the same ten points as every kit. It is new, so few sites are built with it yet.`;
    case "recheck":
      return `Something in it changed after the check of ${signedOn(kit)}, so it is being looked at again. The pictures show the checked version.`;
    case "draft":
      return "Not published yet: it still has to pass its check.";
  }
}

/** The two ways to install a kit. */
export const kitInstall = (kit: Kit) => ({ newProject: installCommand(`kit-${kit.id}`), existingTheme: installCommand(`kit-${kit.id}-items`) });

const bash = (code: string) => `\`\`\`bash\n${code}\n\`\`\``;

/** The kit's items as a table, screen by screen. */
function pieces(kit: Kit): string[] {
  return kit.screens.flatMap((s) => [
    ...(kit.screens.length > 1 ? [`### ${s.title}`, ""] : []),
    "| Place | Item | Why it is here |",
    "| --- | --- | --- |",
    ...s.sections.map((x) => `| ${slotName(x.slot)} | [${x.pick}](${itemMd(x.pick)})${kit.accents.includes(x.pick) ? " (accent)" : ""} | ${x.why}${x.optional ? " Installed, but not on the page." : ""} |`),
    "",
  ]);
}

function avoid(kit: Kit): string {
  const { slugs, families, note } = kit.doNotMix;
  const list = [...slugs.map((s) => `\`${s}\``), ...families.map((f) => FAMILY_NAMES[f])];
  return `${note} Keep out: ${list.join(", ")}.`;
}

const pictures = (kit: Kit) =>
  shotsOf(kit).map((s) => `- ${kit.screens.length > 1 ? `${kit.screens.find((x) => x.id === s.screen)?.title}, ` : ""}${s.width} px, ${s.mode}${s.preset ? `, ${s.preset} colours` : ""}: ${url(kitPicturePath(kit.id, s))}`);

/** The instructions an agent follows to build a site with the kit. */
export function kitPrompt(kit: Kit): string {
  const install = kitInstall(kit);
  const type = SITE_TYPES[kit.siteType];
  const screens = kit.screens.map((s) => ({ title: s.title, ...screenImport(kit, s) }));
  const [home, ...others] = screens;
  return [
    `Build my ${type.ask} with the ${kit.name} style kit from ${SITE_NAME} (a React, Tailwind and shadcn/ui kit).`,
    "",
    `${kit.name}: ${kit.tagline} The kit is a finished design: keep its look and change its content.`,
    `Kit page: ${url(kitPath(kit.id))} (as Markdown: ${url(kitMarkdownPath(kit.id))})`,
    "",
    "## 1. Install",
    "",
    "Run one command from the project's root. It needs shadcn/ui (a components.json); if there is none, ask me before setting it up. The same command works in Next.js and Vite.",
    "",
    "A new project, or one whose theme may be replaced (pages, items, colours and fonts):",
    "",
    bash(install.newProject),
    "",
    "A project that keeps its own colours and fonts (pages and items only):",
    "",
    bash(install.existingTheme),
    "",
    "If you cannot tell which one I need, ask.",
    "",
    "## 2. Show the pages",
    "",
    `The kit's files are below, in a Vite project under src/:`,
    "",
    ...kitTargets(kit).map((t) => `- ${t}`),
    "",
    `Render the first screen${others.length ? `, ${home.title},` : ""} on the home page:`,
    "",
    "```tsx",
    `import { ${home.component} } from "@/${home.file}";`,
    "",
    `export default function Page() {\n  return <${home.component} />;\n}`,
    "```",
    "",
    ...(others.length ? ["Give each other screen a route of its own, and point the links between them there:", "", ...others.map((s) => `- ${s.title}: \`${s.component}\` from \`@/${s.file}\``), ""] : []),
    `The kit looks best in ${kit.bestMode} mode${kit.modes.length > 1 ? " and works in both" : ""}. Dark mode is the \`dark\` class on <html>.`,
    "",
    "## 3. What is in it",
    "",
    ...pieces(kit),
    "## 4. Rules",
    "",
    "- Use only the items in the table. If the site needs another one, ask me first and say why.",
    "- Colours come from theme tokens only (bg-primary, text-muted-foreground), never raw values. Add no fonts.",
    kit.accents.length ? `- The accents are ${kit.accents.map((a) => `\`${a}\``).join(" and ")}. Do not add another.` : "- The kit has no accent, on purpose. Do not add one.",
    `- ${avoid(kit)}`,
    ...(kit.gaps?.length ? [`- The kit does not cover: ${kit.gaps.join("; ")}. Ask me before you design these.`] : []),
    "",
    "## 5. Replace the content",
    "",
    "Every word, number, name, link and picture in the kit is a demo about an invented business. Ask me for mine and replace all of it, page titles and image descriptions included. Leave out a section I have nothing for; never invent customers, quotes or figures. When you are done, search the kit's files for what is left of the demo.",
    "",
    ...(hasDemoPictures(kit) ? [`The photos do not come with the install: their addresses start with /demo/, a folder only ${SITE_NAME}'s own site has, so they are broken until you replace them. Put mine in public/ and change the addresses in the kit's content file.`, ""] : []),
    "## 6. Check your work",
    "",
    `Run the project and take screenshots in light and dark, ${kit.screens[0].capture === "full" ? "of the whole page at 1280 px and 390 px wide" : "of one window at 1280 × 800 and 390 × 844"}. Compare them with the checked pictures:`,
    "",
    ...pictures(kit),
    "",
    "The words will differ. Colours, fonts, spacing, corners and the order of the sections should not. Tell me what differs and where; do not put another item in its place.",
    "",
  ].join("\n");
}

/** The kit's page as Markdown. */
export function kitMarkdown(kit: Kit): string {
  const install = kitInstall(kit);
  const signature = signatureOf(kit);
  return [
    `# ${kit.name}`,
    "",
    `> ${kit.tagline}`,
    "",
    `- For: ${oneOf(kit.siteType)}`,
    `- Label: ${labelOf(kit)}. ${labelText(kit)}`,
    `- Page: ${url(kitPath(kit.id))}`,
    `- Agent prompt: ${url(kitPromptPath(kit.id))}`,
    `- Fonts: ${fontsOf(kit).map((f) => `${f.name} (${f.license})`).join(", ")}${signature ? `, ${Math.round(signature.fontBytes / 1024)} KB in all` : ""}`,
    `- Best in: ${kit.bestMode} mode`,
    "",
    "## Install",
    "",
    "New project (pages, items, colours and fonts), Next.js or Vite:",
    "",
    bash(install.newProject),
    "",
    "Existing project (pages and items only):",
    "",
    bash(install.existingTheme),
    "",
    "## What is in the kit",
    "",
    ...pieces(kit),
    "## Do not mix with",
    "",
    avoid(kit),
    "",
    ...(kit.gaps?.length ? ["## Not in this kit yet", "", ...kit.gaps.map((g) => `- ${g}`), ""] : []),
    "## Checked pictures",
    "",
    ...pictures(kit),
    "",
    "## Live",
    "",
    ...kit.screens.map((s) => `- ${s.title}: ${url(kitFramePath(kit.id, s.id, kit.bestMode))}`),
    "",
  ].join("\n");
}

/** One line per signed kit, for /kits/md/kits.md and llms.txt. */
export const kitLines = () => signedKits().map((k) => `- [${k.name}](${url(kitMarkdownPath(k.id))}): ${SITE_TYPES[k.siteType].label}. ${k.tagline} Prompt: ${url(kitPromptPath(k.id))}`);

/** All signed kits as Markdown. */
export function kitsMarkdown(): string {
  const lines = kitLines();
  return [
    `# ${SITE_NAME} style kits`,
    "",
    "> A style kit is a finished page for one kind of site: its items, colours and fonts were chosen together and checked by eye.",
    "",
    ...(lines.length ? [`As data: ${url("/kits.json")}`, "", ...lines] : ["No kit is published yet."]),
    "",
  ].join("\n");
}

/** A file under /kits/md by its name, or undefined for one that does not exist. */
export function kitFile(file: string): string | undefined {
  if (file === "kits.md") return kitsMarkdown();
  const [, id, prompt] = file.match(/^([a-z0-9-]+?)(\.prompt)?\.md$/) ?? [];
  const kit = id ? getKit(id) : undefined;
  if (!kit || !isSigned(kit)) return undefined;
  return prompt ? kitPrompt(kit) : kitMarkdown(kit);
}
export const kitFiles = (): string[] => ["kits.md", ...signedKits().flatMap((k) => [`${k.id}.md`, `${k.id}.prompt.md`])];

/** /kits.json: every signed kit, for an agent to choose from. */
export function kitsJson() {
  return {
    about: "Finished pages for one kind of site each: items, colours and fonts chosen together and checked by eye. Choose one by siteType, show its page to the person you work for, then follow its prompt. Never mix two.",
    kits: signedKits().map((k) => ({
      id: k.id,
      name: k.name,
      siteType: k.siteType,
      family: k.family,
      status: k.status,
      label: labelOf(k),
      signedAt: signatureOf(k)?.signedAt,
      tagline: k.tagline,
      bestMode: k.bestMode,
      page: url(kitPath(k.id)),
      prompt: url(kitPromptPath(k.id)),
      install: kitInstall(k),
      items: k.screens.flatMap((s) => s.sections.map((x) => ({ screen: s.id, place: x.slot, item: x.pick, title: PAGES[x.pick]?.title }))),
      shots: shotsOf(k).map((s) => ({ ...s, url: url(kitPicturePath(k.id, s)) })),
      fonts: fontsOf(k),
      gaps: k.gaps ?? [],
    })),
  };
}
