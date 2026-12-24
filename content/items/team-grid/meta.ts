import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "team-grid",
  title: "Team Grid",
  description: "The people behind the product as cards, compact tiles or a list: photo or initials, name, role, a short bio and social links. Long bios open in place. List is a variant that builds on the grid. The people shown are fictional.",
  section: "Blocks",
  category: "Marketing",
  variants: [
    {
      title: "Team Grid",
      description: "The people behind the product as cards or compact tiles: photo or initials, name, role, location, a clamped bio that opens in place, and labelled social links. The list layout is a variant that builds on it."
    },
    {
      title: "Team List",
      description: "The team as rows: photo or initials, name, role and location, social links, and each bio behind a toggle. Builds on team-grid."
    },
    {
      title: "Team Showcase",
      description: "The team in four layouts: a portrait gallery, a filmstrip that snaps, a directory of expanding rows, or a spotlight with a picker. Profiles open in place, with a copy-email button. Builds on team-grid."
    }
  ],
  usedFor: [
    "Meet the team page",
    "Company about section",
    "Core maintainers list",
    "Advisors and investors",
    "Hiring page people"
  ],
  examples: [
    {
      title: "Team Grid",
      controls: ["Variant","Grid Compact"],
      registry: ["team-grid"],
    },
    {
      title: "List",
      controls: [],
      registry: ["team-list"],
    },
    {
      title: "Showcase",
      controls: ["Layout","Gallery Filmstrip Directory Spotlight"],
      registry: ["team-showcase"],
    }
  ],
  registry: [
    "team-grid",
    "team-list",
    "team-showcase"
  ],
  props: [
    {
      rows: [
        {
          name: "members",
          type: "{ name, role, bio?, avatar?, meta?, links? }[]",
          description: "Without avatar, initials on a neutral circle."
        },
        {
          name: "links",
          type: "{ href, kind?, label? }[]",
          description: "Icon links named \"Ada Park on Discord\" for screen readers. kind is optional: it is detected from the URL (Discord, X, GitHub, LinkedIn, YouTube, mailto: and more; anything else is a website). kind and label override."
        },
        {
          name: "variant",
          type: "\"grid\" | \"compact\" | \"portrait\"",
          default: "\"grid\"",
          description: "Cards, small centred tiles for larger teams, or large 4 / 5 photos with the name under them for a small team (TeamGrid). TeamList shows rows with the bio behind a toggle."
        },
        {
          name: "variant (Showcase)",
          type: "\"gallery\" | \"filmstrip\" | \"directory\" | \"spotlight\"",
          default: "\"gallery\"",
          description: "TeamShowcase layouts. Profiles open in place; a member with an email link gets a Copy email button."
        },
        {
          name: "columns",
          type: "2 | 3 | 4",
          default: "3",
          description: "Grid columns at full width."
        },
        {
          name: "eyebrow / title / lead / align",
          type: "ReactNode / start | center",
          description: "The section heading, on every layout."
        },
        {
          name: "footer",
          type: "ReactNode",
          description: "After the people, e.g. a careers link."
        },
        {
          name: "spacing",
          type: "\"default\" | \"tight\"",
          default: "\"default\"",
          description: "Section padding: 64 / 96px (phone / desktop), or 40 / 56px inside a page or a frame."
        }
      ]
    }
  ],
  handles: [
    "Lays out member cards in 2, 3 or 4 columns by container width, each with an avatar, name, role and an optional location or team line.",
    "Clamps a bio longer than 120 characters to three lines and opens it in place with a Read more button that sets aria-expanded.",
    "Detects the platform of each social link from its URL, and `kind` or `label` override it, so only an href is needed.",
    "Names each link for assistive tech, for example Ada Park on GitHub, and turns a bare email address into a mailto link.",
    "Switches to variant=\"compact\" for larger teams: a centred photo, name and role tile in up to six columns.",
    "Wraps the people in a section with an eyebrow, a title (The team by default), a lead and a footer such as a hiring link."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The cards paint as they are",
      timing: "none"
    },
    {
      state: "Hover a social link",
      moves: "Background and colour change",
      timing: "120ms, ease out"
    },
    {
      state: "Read more",
      moves: "The bio opens to its full length at once",
      timing: "none"
    },
    {
      state: "Resize the container",
      moves: "The grid changes its column count at once",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "avatar",
      title: "Avatar",
      note: "Installed with it. Each member is an avatar, with initials when there is no photo."
    },
    {
      slug: "cta-section",
      title: "CTA section",
      note: "Pairs with it: a closing call to action under the people, such as an open-roles prompt."
    }
  ],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
