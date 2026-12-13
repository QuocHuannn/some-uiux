import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "variants",
  title: "Variants & colours",
  description: "Recolour a whole region with one CSS variable, pick a tone for a status, add a variant of your own with cva, or override a single class with className.",
  section: "Docs",
  category: "",
  usedFor: [],
  examples: [],
  registry: [],
  props: [],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Recolour a region",
      paragraphs: [
        "Core components take their single highlight from `--su-accent` and, on top of it, `--su-accent-foreground`. Neither is set by default: the components fall back to `--primary` and `--primary-foreground`, so nothing changes until you set them. Set them on any element, a card, a section or `:root`, and everything inside follows. The Badge, Tag and Alert `accent` tone stay indigo until you do.",
        "Default Violet Teal Orange",
        "Deploy Cancel AccentSolidReview Live",
        "Build",
        "64%",
        "List Board Graph",
        "Notify meRun on every push",
        "Region recoloured",
        "Everything above reads `--su-accent` from this container.",
        "TSX Copy",
        "<section className=\"[--su-accent:oklch(0.54_0.23_292)] [--su-accent-foreground:oklch(0.985_0_0)]\">",
        "<Button>Deploy</Button>",
        "<Progress label=\"Build\" value={64} />",
        "<Switch defaultChecked label=\"Notify me\" />",
        "</section>",
        "/* or for the whole app, in your CSS */",
        ":root { --su-accent: oklch(0.54 0.23 292); --su-accent-foreground: oklch(0.985 0 0); }",
        ".dark { --su-accent: oklch(0.72 0.17 292); }"
      ]
    },
    {
      title: "Tone",
      paragraphs: [
        "Components that show a status take `tone`: `neutral`, `accent`, `success`, `warning` or `danger`. Badge, Tag and Progress also have `info`. Each tone is correct in light and dark. `accent` follows `--su-accent`; the others are fixed signal colours.",
        "neutralaccentsuccesswarningdanger",
        "neutral accent success warning danger"
      ]
    },
    {
      title: "Add a variant of your own",
      paragraphs: [
        "Each core component exports its look as a `class-variance-authority` map: `buttonVariants`, `progressVariants`, `alertVariants`, `statusDotVariants`, `switchVariants`, `checkboxVariants` and `segmentedThumbVariants`. The files are yours after install, so add an entry and use it.",
        "components/ui/some-uiux/button.tsx Copy",
        "const VARIANT: Record<ButtonVariant, string> = {",
        "primary: \"...\",",
        "// your own",
        "brand: \"bg-fuchsia-600 text-white not-disabled:hover:bg-fuchsia-600/90\",",
        "};",
        "export type ButtonVariant = \"primary\" | \"secondary\" | \"ghost\" | \"destructive\" | \"quiet\" | \"brand\";",
        "<Button variant=\"brand\">Upgrade</Button>",
        "// on a link, without a Button",
        "<a className={buttonVariants({ variant: \"brand\", size: \"lg\" })} href=\"/pricing\">Upgrade</a>"
      ]
    },
    {
      title: "Override with className",
      paragraphs: [
        "`cn` in `lib/some-uiux/utils.ts` is `clsx` plus `tailwind-merge`, so a class you pass always beats the component’s own `bg-*`, `text-*`, `rounded-*` and `p-*`. Variants such as `dark:` and `hover:` are kept apart.",
        "Rounded and green Custom badge",
        "TSX Copy",
        "<Button className=\"rounded-full bg-emerald-600 px-5 text-white\">Rounded and green</Button>"
      ]
    },
    {
      title: "Chart colours",
      paragraphs: [
        "Chart series take `--chart-1` to `--chart-5` and fall back to the built-in palette, so setting them on `:root` or on a container restyles every chart inside. See [Theming](/docs/theming#theme-tokens) for the full token list."
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
