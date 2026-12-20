import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "poll-results",
  title: "Poll Results",
  description:
    "A one-question poll that turns into its results where it stands. Pressing an option counts the vote; every bar fills from the left to its share while the percentages count up, and the leader's check lands last. Shares are rounded so they add up to 100 while equal counts keep equal shares, a tie is named as a tie, counts that keep arriving glide the bars, a vote can be changed, and a closed poll shows only its results.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Quick polls in a community post, a team channel or a newsletter",
    "A one-tap vote on a meeting slot, a name or a design direction",
    "The final results of a poll that has closed",
  ],
  examples: [
    { title: "Poll Results", controls: ["Change vote", "On Off", "Others voting", "On Off", "Demo"], registry: ["poll-results"] },
    { title: "Closed and tied", controls: [], registry: ["poll-results"] },
  ],
  registry: ["poll-results"],
  props: [
    {
      rows: [
        { name: "question", type: "string", default: "required", description: "Shown above the options and names the group." },
        { name: "options", type: "{ id, label, votes }[]", default: "required", description: "The choices with their counts. Pass the new counts after a vote; the bars glide to them." },
        { name: "value / defaultValue", type: "string | null", default: "- / null", description: "The option the reader voted for. A value on load shows the results at once, without the fill." },
        { name: "onVote", type: "(id, previous) => void", description: "A vote (id), a changed vote's take-back (id null, previous). Update your counts here." },
        { name: "changeable", type: "boolean", default: "false", description: "A Change vote button after voting; it takes the vote back and returns to the options." },
        { name: "closed", type: "boolean", default: "false", description: "Results only, marked Final; nothing to press." },
        { name: "announce", type: "boolean", default: "true", description: "Read the outcome once the bars land: who leads with what share, or who is tied." },
        { name: "noun", type: "(count) => string", default: "\"vote(s)\"", description: "The word after the total: \"ballots\", \"replies\"." },
      ],
    },
    {
      title: "pollShares(votes)",
      rows: [{ name: "votes", type: "number[]", description: "Whole percentages by largest remainder: each share rounded down, then the leftover points go to the largest remainders, so they add up to 100. Equal counts always get equal shares: if the leftover cannot cover a whole tie, the tie stays rounded down and the sum falls a point or two short (1 · 1 · 1 reads 33 · 33 · 33)." }],
    },
  ],
  handles: [
    "Each option turns into its own result bar in place, so the reader's eye and focus stay on what they picked; the rows become aria-disabled rather than disabled, so focus is never dropped.",
    "Shares add up to 100 (largest remainder), except that equal counts never show different shares: a three-way tie reads 33 · 33 · 33, not 34 · 33 · 33.",
    "A tie gives every leader the check, and the announcement says they are tied.",
    "Live counts after the vote glide the bars and roll the total; the outcome is spoken only once, when the bars land.",
    "Change vote takes the vote back through onVote and hands focus to the option that was picked.",
    "A vote already on load, or a closed poll, shows the results without replaying the fill.",
    "Long labels wrap inside their bar; the share column keeps its width.",
  ],
  states: [
    { state: "Vote", moves: "Every bar slides in from the left to its share, 40ms apart, while the percentages count up", timing: "420ms, ease out" },
    { state: "Bars land", moves: "The leader's label turns to ink and its check pops from 30% past full size", timing: "after 420ms; 420ms" },
    { state: "Counts change", moves: "Bars glide to the new shares; the total's changed digits roll", timing: "420ms" },
    { state: "Reduced motion", moves: "Bars, numbers and the check appear at their final state", timing: "0ms" },
  ],
  worksWith: [
    { slug: "feature-voting", title: "Feature Voting", note: "For a running list people upvote over weeks, not one question." },
    { slug: "rating", title: "Rating", note: "When the answer is a score, not a choice." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Before the vote each option is a plain button named by its label. After it, each is named with its share, its count, whether it was your vote and whether it leads, and a polite live region reads the outcome once. The bars and numbers are decorative copies of those names.",
      ],
    },
  ],
  whenToUse: ["One question with a handful of answers, where seeing the result right after voting is the reward.", "Showing the final tally of a poll in the same shape people voted in."],
  whenNotToUse: [
    "Ranked lists people vote up over time: use [Feature Voting](/docs/feature-voting).",
    "Survey questions where seeing others' answers would sway the next person: show results later, or not at all.",
  ],
};

export default meta;
