import { COVER_PALETTES, coverSvg } from "@/components/ui/some-uiux/blocks/content/content-table-utils";
import type { DeskPost } from "@/components/ui/some-uiux/blocks/content/editorial-desk-utils";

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

export const POSTS: DeskPost[] = [
  { id: "p1", title: "Untitled draft about caching", slug: "caching-draft", status: "draft", author: THEO, tags: ["Engineering"], updatedAt: NOW - 9 * MIN, cover: cover(0), seo: 38, ai: { title: "Why our cache stopped slowing the first request" } },
  { id: "p2", title: "A calmer way to review a long draft", slug: "calmer-draft-review", status: "review", author: THEO, tags: ["Product", "Writing"], updatedAt: NOW - 26 * MIN, cover: cover(1), seo: 71 },
  { id: "p3", title: "Writing release notes with a model", slug: "release-notes-model", status: "scheduled", author: THEO, tags: ["Engineering", "AI"], updatedAt: NOW - 2 * HOUR, scheduledAt: NOW + 8 * DAY + 12 * HOUR + 59 * MIN, cover: cover(2), seo: 82 },
  { id: "p4", title: "Why we moved to weekly releases", slug: "weekly-releases", status: "published", author: MARA, tags: ["Engineering"], updatedAt: NOW - 3 * HOUR, cover: cover(2), seo: 90 },
  { id: "p5", title: "The case for fewer settings", slug: "fewer-settings", status: "review", author: RAVI, tags: ["Product"], updatedAt: NOW - 4 * HOUR, cover: cover(1), seo: 66, imagesMissingAlt: 1, ai: { altText: "A settings panel with most of its switches removed." } },
  { id: "p6", title: "Keyboard shortcuts we almost shipped", slug: "keyboard-shortcuts", status: "scheduled", author: THEO, tags: ["Product"], updatedAt: NOW - 6 * HOUR, scheduledAt: NOW + 5 * DAY + 2 * HOUR + 59 * MIN, cover: cover(3), seo: 80 },
  { id: "p7", title: "Notes from the autumn design offsite", slug: "autumn-offsite-notes", status: "scheduled", author: JUNE, tags: ["Design", "Culture"], updatedAt: NOW - 2 * DAY, scheduledAt: NOW + 2 * DAY - 2 * HOUR - MIN, cover: cover(4), seo: 78 },
  { id: "p8", title: "Pricing page teardown", slug: "pricing-teardown", status: "draft", author: RAVI, tags: ["Growth"], updatedAt: NOW - 3 * DAY, cover: cover(5), seo: 47, ai: { title: "A pricing page teardown: what each block is for" } },
  { id: "p9", title: "Ten small changes that made onboarding shorter", slug: "shorter-onboarding", status: "published", author: RAVI, tags: ["Product", "Growth"], updatedAt: NOW - 5 * DAY, cover: cover(3), seo: 88, imagesMissingAlt: 2, ai: { altText: "A phone showing a three-step setup list, the last step ticked." } },
  { id: "p10", title: "How we write a changelog people read", slug: "changelog-people-read", status: "published", author: MARA, tags: ["Writing"], updatedAt: NOW - 8 * DAY, cover: cover(5), seo: 92 },
  { id: "p11", title: "What a good empty state says", slug: "good-empty-state", status: "draft", author: JUNE, tags: ["Design"], updatedAt: NOW - 9 * DAY, cover: cover(0), seo: 66, ai: { stoppedAt: "Stops after the second example. A closing paragraph is drafted." } },
  { id: "p12", title: "A reading list for the quiet weeks", slug: "quiet-weeks-reading", status: "published", author: MARA, tags: ["Culture"], updatedAt: NOW - 10 * DAY, cover: cover(4), seo: 78, imagesMissingAlt: 1, ai: { altText: "A stack of paperbacks beside a mug on a windowsill." } },
  { id: "p13", title: "Our first year of public changelogs", slug: "changelog-year-one", status: "archived", author: THEO, tags: ["Writing"], updatedAt: NOW - 40 * DAY, cover: cover(1), seo: 79 },
];

export const PREVIOUS = { published: 1, staleDrafts: 2, seo: 66, missingAlt: 6 };

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
