import { coverSvg, COVER_PALETTES, type Post } from "@/components/ui/some-uiux/blocks/content/content-table-utils";

/** The fixed clock of the demo: ages and dates read the same on every run. */
export const NOW = Date.UTC(2026, 10, 27, 12, 0, 0);
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const cover = (i: number) => ({ src: coverSvg(...COVER_PALETTES[i]) });
const THEO = { name: "Theo Alder" };
const MARA = { name: "Mara Quinn" };
const RAVI = { name: "Ravi Sen" };
const JUNE = { name: "June Okafor" };

export const POSTS: Post[] = [
  { id: "p1", title: "Untitled draft about caching", slug: "caching-draft", status: "draft", author: THEO, tags: ["Engineering"], updatedAt: NOW - 9 * MIN, cover: cover(0), seo: 22 },
  { id: "p2", title: "A calmer way to review a long draft", slug: "calmer-draft-review", status: "review", author: THEO, tags: ["Product", "Writing"], updatedAt: NOW - 26 * MIN, cover: cover(1), seo: 64 },
  { id: "p3", title: "Writing release notes with a model", slug: "release-notes-model", status: "scheduled", author: THEO, tags: ["Engineering", "AI"], updatedAt: NOW - 2 * HOUR, scheduledAt: NOW + 8 * DAY + 12 * HOUR + 58 * MIN, cover: cover(2), seo: 81 },
  { id: "p4", title: "Why we moved to weekly releases", slug: "weekly-releases", status: "published", author: MARA, tags: ["Engineering"], updatedAt: NOW - 3 * HOUR, cover: cover(2), seo: 92 },
  { id: "p5", title: "The case for fewer settings", slug: "fewer-settings", status: "review", author: RAVI, tags: ["Product"], updatedAt: NOW - 4 * HOUR, cover: cover(1), seo: 71, imagesMissingAlt: 1 },
  { id: "p6", title: "Keyboard shortcuts we almost shipped", slug: "keyboard-shortcuts", status: "scheduled", author: THEO, tags: ["Product"], updatedAt: NOW - 6 * HOUR, scheduledAt: NOW + 5 * DAY + 2 * HOUR + 58 * MIN, cover: cover(3), seo: 77 },
  { id: "p7", title: "Notes from the autumn design offsite", slug: "autumn-offsite-notes", status: "scheduled", author: JUNE, tags: ["Design", "Culture"], updatedAt: NOW - 2 * DAY, scheduledAt: NOW + 2 * DAY - 2 * HOUR - 2 * MIN, cover: cover(4), seo: 68 },
  { id: "p8", title: "Pricing page teardown", slug: "pricing-teardown", status: "draft", author: RAVI, tags: ["Growth"], updatedAt: NOW - 3 * DAY, cover: cover(5), seo: 55 },
  { id: "p9", title: "Ten small changes that made onboarding shorter", slug: "shorter-onboarding", status: "published", author: RAVI, tags: ["Product", "Growth"], updatedAt: NOW - 5 * DAY, cover: cover(3), seo: 88, imagesMissingAlt: 2 },
  { id: "p10", title: "How we write a changelog people read", slug: "changelog-people-read", status: "published", author: MARA, tags: ["Writing"], updatedAt: NOW - 8 * DAY, cover: cover(5), seo: 90 },
  { id: "p11", title: "A reading list for the quiet weeks", slug: "quiet-weeks-reading", status: "draft", author: JUNE, tags: ["Culture"], updatedAt: NOW - 9 * DAY, cover: cover(0), seo: 60, imagesMissingAlt: 1 },
  { id: "p12", title: "Moving our docs to a single sidebar", slug: "single-sidebar-docs", status: "published", author: MARA, tags: ["Design", "Engineering"], updatedAt: NOW - 11 * DAY, cover: cover(4), seo: 84 },
  { id: "p13", title: "Our first year of public changelogs", slug: "changelog-year-one", status: "archived", author: THEO, tags: ["Writing"], updatedAt: NOW - 40 * DAY, cover: cover(1), seo: 79 },
];

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
