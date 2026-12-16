import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "feature-voting",
  title: "Feature Voting",
  description: "A public ideas board for your product. Each request shows its status, area and comment count next to a vote pill whose count rolls digit by digit. Top, New and Trending glide the rows into their new order in one move, and a vote never shuffles the row you are pointing at. The box for a new idea lists close matches as you type, each with its own vote button, so people back an existing request instead of posting it again. Votes and posts show at once and roll back with a message if saving fails. As a fuller board it adds status filters with live counts, an area picker for new ideas, and comment threads that open in place with team replies and a reply field.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["A public page where customers vote on and suggest ideas", "A feedback panel inside the app that also shows what is planned and shipped", "Cutting duplicate requests before they are posted"],
  examples: [
    { title: "Feature Voting", controls: ["Votes", "Votes fail to save", "Posting", "Fail the next post"], registry: ["feature-voting", "switch"] },
    { title: "Trending, signed out", controls: [], registry: ["feature-voting"] },
    { title: "Edge cases", controls: ["Case", "Many Long Empty"], registry: ["feature-voting", "segmented-control"] },
    { title: "Status filters and comments", controls: ["Next comment", "Saves Fails"], registry: ["feature-voting", "segmented-control"] },
  ],
  registry: ["feature-voting"],
  props: [
    {
      rows: [
        { name: "title / description", type: "string", default: '"Ideas" / one line', description: "The board heading and the line under it." },
        { name: "defaultRequests", type: "FeatureRequest[]", description: "The starting list. A FeatureRequest is { id, title, details?, votes, voted?, status, area?, comments?, createdAt (ISO date), trend? (votes in the last seven days) }. The board owns the list from then on." },
        { name: "defaultSort / onSortChange", type: '"top" | "new" | "trending"', default: '"top"', description: "Top sorts by votes, New by createdAt, Trending by trend (ties by votes). The order is taken when the sort changes or an idea is posted, never on a vote." },
        { name: "onVote", type: "(id, voted, signal) => Promise<void>", description: "Saves a vote. The row has already flipped; a rejection flips it back and announces it. Voting on the same row again aborts the earlier request." },
        { name: "onSubmit", type: "(draft: { title, details }, signal) => Promise<FeatureRequest | void>", description: "Saves a new idea, which is already on top with your vote. Resolve with the saved request to replace the temporary one, or reject to remove it and give the text back with the error." },
        { name: "findSimilar", type: "(query, requests) => FeatureRequest[]", default: "shared words", description: "Possible duplicates for the draft title; the first three are shown under the field. The default matches content words and 4-letter prefixes, ignoring filler words." },
        { name: "onOpenRequest", type: "(id) => void", description: "Makes each title a button, e.g. to open a detail page." },
        { name: "signedOutMessage", type: "string", description: "Signed-out mode: the composer is replaced with this message and the vote pills are disabled with it as their tooltip. Threads stay readable without the reply field." },
        { name: "statusFilter", type: "boolean", default: "false", description: "Adds a row of status filters (All, Under review, Planned, Building, Shipped) with live counts; arrow keys move between them and the row scrolls sideways on narrow cards. Posting while a filter would hide the new idea switches back to All." },
        { name: "areas", type: "string[]", description: "Areas a new idea can be filed under, picked as chips in the composer; the first is preselected and onSubmit receives it as area." },
        { name: "FeatureRequest.thread / onReply", type: "FeatureReply[] / (requestId, body, signal) => Promise<FeatureReply | void>", description: "A FeatureReply is { id, by, body, when, staff? }; staff replies carry a Team tag. A request with a thread turns its comment count into a button that opens the thread in place, and a reply field. Replies show at once; resolve with the saved comment, or reject to take it back and return the text with the error." },
        { name: "currentUser", type: "string", default: '"You"', description: "Author name on new comments." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Counts roll with the kit Odometer, per row and in the total, up for a vote and down for a removed one",
    "Sorting glides every row from its old place to its new one with useFlip; a vote changes the count only, so nothing jumps under the pointer",
    "Close matches appear under the field from the third character, and voting there updates the same row in the list",
    "Posting: an empty title disables Post idea; a title under six characters is flagged on the field; titles stop at 100 characters with a counter",
    "Optimistic votes and posts with rollback; rapid repeated votes on one row abort the older request so only the last one counts",
    "Long titles and details wrap (details clamp to two lines), and the vote pill keeps its size",
    "Signed out: the board stays readable while voting and posting are disabled with a reason",
    "Status filters count every status as votes and posts land; an empty filter says so instead of showing a blank list",
    "Threads fold open under their request; Escape inside a thread closes it and returns focus to its count, and posting keeps focus in the reply field",
  ],
  states: [
    { state: "Vote", moves: "Pill fills with the primary colour, digits roll", timing: "150ms fill; 420ms roll" },
    { state: "Sort", moves: "Rows glide to their new places", timing: "glide 410ms" },
    { state: "Typing an idea", moves: "Details and close matches fold open", timing: "glide" },
    { state: "Posted", moves: "The new row fades in on top", timing: "240ms" },
    { state: "Save failed", moves: "Vote or row rolls back, message announced", timing: "instant" },
    { state: "Filter", moves: "Rows outside the status leave; the rest glide into place", timing: "glide 410ms" },
    { state: "Thread", moves: "Comments fold open; a new comment fades in at the end", timing: "glide, 240ms" },
    { state: "Empty", moves: "A line inviting the first idea", timing: "none" },
    { state: "Reduced motion", moves: "Counts and order change in place", timing: "0ms" },
  ],
  worksWith: [
    { slug: "segmented-control", title: "Segmented Control", note: "The Top / New / Trending switch." },
    { slug: "badge", title: "Badge", note: "The status chips." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The board is a section named by its title and the ideas are a list named by the current sort. Each vote pill is a toggle with aria-pressed and a name that carries the title and the count. Status chips use a dot and a word, never colour alone.",
        "The field is labelled, and its description points at the error or at the close matches below it. One polite live region confirms each vote, post and rollback.",
      ],
    },
    {
      title: "Order",
      paragraphs: ["Rows reorder only when someone picks a sort or posts an idea. Re-sorting on every vote would move the row a person just clicked."],
    },
  ],
  whenToUse: ["A request board where people vote on ideas and suggest new ones."],
  whenNotToUse: ["A roadmap with a column per stage: use a kanban board.", "Quick feedback on one screen: use a short feedback form.", "Notes on what already shipped: use a changelog."],
};

export default meta;
