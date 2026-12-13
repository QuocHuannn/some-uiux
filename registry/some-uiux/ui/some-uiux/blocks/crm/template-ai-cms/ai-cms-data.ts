/** The fictional content of the AI CMS template: Lantern Studio's posts, its media and saved versions. Replace with yours. */
import type { MediaAsset, Post, Revision } from "./ai-cms-utils";

/** A fixed clock keeps the first render the same on the server and the client. */
export const NOW = Date.parse("2026-11-27T16:50:00Z");
const MIN = 60_000;
const H = 60 * MIN;
const D = 24 * H;

export const ME = { name: "Maya Quinn", initials: "MQ" };
export const SITE = "Lantern Studio";

export const DEFAULT_ASSETS: MediaAsset[] = [
  { id: "harbour", name: "harbour-morning.jpg", size: "430 KB", alt: "Two wooden boats moored in a calm harbour at sunrise.", art: { from: "#f1c9a5", to: "#6d8fa8", motif: "hills" } },
  { id: "settings", name: "settings-panel.png", size: "122 KB", suggestedAlt: "A settings panel with most of its switches removed.", art: { from: "#a9d3b1", to: "#4f8a68", motif: "bars" } },
  { id: "onboarding-steps", name: "setup-steps.png", size: "96 KB", suggestedAlt: "A phone showing a three-step setup list, the last step ticked.", art: { from: "#f3b38f", to: "#b65a46", motif: "bars" } },
  { id: "onboarding-before", name: "onboarding-before.png", size: "104 KB", art: { from: "#e9a07c", to: "#8f4b3c", motif: "grid" } },
  { id: "launch", name: "launch-cover.jpg", size: "531 KB", alt: "Soft folds of violet fabric in warm light.", art: { from: "#d6b4e8", to: "#7a4f9a", motif: "circle" } },
  { id: "offsite", name: "team-offsite.jpg", size: "211 KB", alt: "Six people around a long table with laptops and coffee.", art: { from: "#9cc2de", to: "#3c6e94", motif: "hills" } },
  { id: "pricing-chart", name: "pricing-chart.png", size: "366 KB", alt: "A bar chart of plan sign-ups, the team plan highest.", art: { from: "#bfe6d4", to: "#5aa98a", motif: "bars" } },
  { id: "kitchen", name: "kitchen-table.jpg", size: "188 KB", art: { from: "#e6d3a3", to: "#8a7a45", motif: "circle" } },
  { id: "window", name: "window-light.jpg", size: "239 KB", alt: "A laptop on a wooden desk by a bright window.", art: { from: "#cfd9c4", to: "#6f7f5a", motif: "hills" } },
  { id: "release", name: "release-notes.png", size: "158 KB", alt: "A changelog page with three short entries.", art: { from: "#b7b3e6", to: "#5a5699", motif: "grid" } },
];

const WEEKLY = `A weekly release is not a faster release. It is a smaller one, and the smaller size is what changed how we work.

## What we did before

We shipped when a feature was done. Some weeks that meant nothing, and some weeks it meant six things at once, with one person left holding the notes.

## What changed

Every Thursday we cut what is ready. What is not ready waits a week. Nobody argues about a date, because the date is always the next Thursday.

- Smaller changes are easier to review.
- A bad release is easier to undo.
- The changelog writes itself from the week.

Read more about [how we write a changelog](/blog/changelog-people-read) and the [original proposal](https://example.com/weekly-proposal).`;

export const DEFAULT_POSTS: Post[] = [
  {
    id: "caching",
    title: "Untitled draft about caching",
    slug: "caching-draft",
    status: "draft",
    author: "Tomas Reyes",
    tags: ["Engineering"],
    updatedAt: NOW - 9 * MIN,
    body: `The first request after a deploy took four seconds. Every request after it took ninety milliseconds.

We warmed the cache on boot and the first request got fast too.`,
    suggestedTitle: "Why our cache stopped slowing the first request",
  },
  {
    id: "calmer-review",
    title: "A calmer way to review a long draft",
    slug: "calmer-draft-review",
    status: "review",
    author: "Mira Okafor",
    tags: ["Writing", "Process"],
    updatedAt: NOW - 26 * MIN,
    description: "Read it once for the argument, once for the sentences, and leave notes the writer can act on in one pass.",
    coverId: "window",
    body: `A long draft deserves two reads, not one.

## Read for the argument

On the first pass, only ask whether the post says one thing and says it early.

Then read for the sentences.

On the second pass, mark the sentences you had to read twice. See [our style notes](/blog/style) and [the review checklist](https://example.com/review).`,
  },
  {
    id: "release-notes",
    title: "Writing release notes with a model",
    slug: "release-notes-model",
    status: "scheduled",
    author: "Maya Quinn",
    tags: ["AI", "Product"],
    updatedAt: NOW - 2 * H,
    publishAt: Date.parse("2026-12-06T09:30:00Z"),
    coverId: "release",
    body: `We give the model the merged changes of the week and ask for three lines a customer would care about.

## What we feed it

Titles of merged changes, never the diffs.

## What we keep

A person edits every line. Read [how we write a changelog](/blog/changelog-people-read) and [the prompt we use](https://example.com/prompt).`,
    suggestedDescription: "How we turn a week of merged changes into three release notes a customer reads, with a person editing every line.",
  },
  {
    id: "weekly-releases",
    title: "Why we moved to weekly releases",
    slug: "weekly-releases",
    status: "published",
    author: "Mira Okafor",
    tags: ["Process", "Engineering"],
    updatedAt: NOW - 3 * H,
    publishAt: NOW - 2 * D,
    description: "A weekly release is not a faster release. It is a smaller one, and the smaller size changed how we review, undo and write notes.",
    coverId: "launch",
    body: WEEKLY,
  },
  {
    id: "fewer-settings",
    title: "The case for fewer settings",
    slug: "fewer-settings",
    status: "review",
    author: "Maya Quinn",
    tags: ["Design"],
    updatedAt: NOW - 4 * H,
    description: "Every switch is a decision we pushed onto the reader. We removed eleven of them and nobody asked for one back.",
    body: `Every setting is a decision we did not make.

![](media:settings)

## What we removed

Eleven switches, most of them defaults nobody changed.

## What came back

Nothing. Read [the audit](/blog/settings-audit) and [the support numbers](https://example.com/support).`,
  },
  {
    id: "keyboard",
    title: "Keyboard shortcuts we almost shipped",
    slug: "keyboard-shortcuts",
    status: "scheduled",
    author: "Tomas Reyes",
    tags: ["Product"],
    updatedAt: NOW - 6 * H,
    publishAt: Date.parse("2026-12-02T14:58:00Z"),
    body: `Forty shortcuts went into the first design.

## How we chose

We kept the ones people tried twice.

## What we miss

Read [the list](/blog/shortcuts) and [the research](https://example.com/keys).`,
  },
  {
    id: "offsite",
    title: "Notes from the autumn design offsite",
    slug: "autumn-offsite-notes",
    status: "scheduled",
    author: "Mira Okafor",
    tags: ["Team"],
    updatedAt: NOW - 2 * D,
    publishAt: Date.parse("2026-11-29T09:58:00Z"),
    description: "Two days, six people and one long table: what we decided about the editor and what we left for next year.",
    coverId: "offsite",
    body: `Two days, six people, one long table.

## Decided

The editor gets one side panel, not three.

## Left for later

Read [the agenda](/blog/offsite-agenda) from both days.`,
  },
  {
    id: "pricing",
    title: "Pricing page teardown",
    slug: "pricing-teardown",
    status: "draft",
    author: "Maya Quinn",
    tags: ["Marketing"],
    updatedAt: NOW - 9 * D,
    description: "We took our own pricing page apart line by line and rewrote what a buyer could not answer in ten seconds.",
    coverId: "pricing-chart",
    body: `We took our pricing page apart line by line.

## The ten-second test

Can a buyer say what they pay?

## What we rewrote

We kept the old page next to the new one for a week.`,
  },
  {
    id: "onboarding",
    title: "Ten small changes that made onboarding shorter",
    slug: "shorter-onboarding",
    status: "published",
    author: "Tomas Reyes",
    tags: ["Product", "Design"],
    updatedAt: NOW - 5 * D,
    publishAt: NOW - 4 * D,
    description: "No single change cut onboarding in half. Ten small ones did, from one field less to a list that ticks itself.",
    body: `No single change cut onboarding in half.

![](media:onboarding-before)

## The ten changes

One field less, then another.

![](media:onboarding-steps)

## The result

Read [the numbers](/blog/onboarding-numbers) and [the study](https://example.com/study).`,
  },
  {
    id: "changelog",
    title: "How we write a changelog people read",
    slug: "changelog-people-read",
    status: "published",
    author: "Mira Okafor",
    tags: ["Writing"],
    updatedAt: NOW - 8 * D,
    publishAt: NOW - 10 * D,
    description: "Three lines a week, written for the person who uses the product, not the person who built it. Here is our template.",
    coverId: "harbour",
    body: `Three lines a week.

## Who it is for

The person who uses the product.

## Our template

Read [an example](/changelog) and [the template](https://example.com/template).`,
  },
];

/** Saved versions of the posts, newest first. Autosaves join these while you edit. */
export const DEFAULT_REVISIONS: Record<string, Revision[]> = {
  "weekly-releases": [
    { id: "w3", at: NOW - 3 * H, by: "Mira Okafor", label: "Final draft", title: "Why we moved to weekly releases", body: WEEKLY },
    {
      id: "w2",
      at: NOW - 6 * H,
      by: "Tomas Reyes",
      label: "Manual save",
      title: "Why we moved to weekly releases",
      body: WEEKLY.replace("A weekly release is not a faster release. It is a smaller one, and the smaller size is what changed how we work.", "A weekly release is not a faster release. It is a smaller one."),
    },
    { id: "w1", at: NOW - D - 2 * H, by: "Mira Okafor", label: "First draft", title: "Weekly releases", body: "We now release every Thursday.\n\n## Why\n\nSmaller changes." },
  ],
};
