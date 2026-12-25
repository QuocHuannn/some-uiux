import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-forum",
  title: "Forum",
  description:
    "A forum about one machine, where every solved question says which part it was. Type what yours does and the machine goes to outline, except for the parts that turned out to be the cause for the people who asked before, each with how often. Marking an answer means naming the part, so the drawing gets better with every solved thread. Behind it is a whole forum: search that knows \"petrol\" and \"fuel\" are the same, a question form that shows earlier answers while the title is typed, drafts that survive a reload, new replies that wait until you ask for them, quoting by selecting words, and reports, hidden posts and closed threads for whoever looks after it.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A community around one machine, instrument, camera or car", "Peer support for a product people repair themselves", "A question and answer board where most things have been asked before", "A small club's forum that one person looks after"],
  examples: [
    { title: "Forum", controls: [], registry: ["template-forum"] },
    { title: "Looking after it", controls: [], registry: ["template-forum"] },
    { title: "One sewing machine", controls: [], registry: ["template-forum"] },
  ],
  registry: ["template-forum"],
  props: [
    {
      rows: [
        { name: "forum", type: "Forum", default: "a made-up one about a moped", description: "Its name, `parts`, `people`, `threads`, `words` that mean the same to the search, `examples` of symptoms and the `reasons` for reporting. A thread has posts; `answer` holds the post that fixed it and the part it was; `talk` marks a thread with nothing to solve." },
        { name: "load", type: "() => Promise<Forum>", description: "Gets the forum instead. The page shows itself loading, and a retry when it rejects." },
        { name: "drawing", type: "Drawing", default: "a moped", description: "Your machine: its size, a tag with a place for every part, and `Art`, SVG groups that take `part(id)` as their class. The second example's file is one to copy." },
        { name: "me", type: "string", default: "the first person", description: "Who is reading. The asker can mark an answer; a person with `mod` can also hide, restore and close." },
        { name: "onSave", type: "(change) => Promise<void>", default: "keeps it on the page", description: "Saves one change: ask, reply, mark, unmark, thank, follow, report, keep, unkeep, hide, restore or close. Reject with an Error and nothing changes on the page; the message is shown where the button was and what was typed stays." },
        { name: "listen", type: "(add) => () => void", description: "Subscribe to posts by others: call `add(threadId, post)` for each, and return what stops it. In an open thread they wait behind a button." },
        { name: "seen", type: "Record<string, string>", description: "Until when the reader has read each thread, from your server. The browser keeps it from then on." },
        { name: "storageKey", type: "string | null", default: "from the forum's name", description: "Where drafts and what was read are kept in the browser. null keeps nothing." },
        { name: "now", type: "string", default: "the demo's moment, or the clock", description: "An ISO time to stand still at, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "forum-data.ts, forum-utils.ts", description: "PILVI, the made-up forum. The types, the search, the count of parts and `apply`, which turns one change into a new forum, are plain functions without React." },
      ],
    },
  ],
  handles: [
    "Answers \"has anybody had this\" while it is typed: how many asked, what it was and how often, and how many are still open.",
    "Counts a thread only when the words are in the question itself. A word that only comes up in a reply finds the thread, says so, and stays out of the count.",
    "Knows that petrol, fuel and gas are one word and that dies, stalls and cuts out are too, from a list you own. When no question has every word it says so and shows the ones with most of them, and when only a few have, the near misses follow.",
    "Filters by pressing a part on the machine, and by solved, open or followed.",
    "Turns a search without results into a question with its title filled in, and keeps showing earlier answers while the title is changed.",
    "Keeps every draft, a question and one reply per thread, through a reload and across tabs. It says so when the browser refuses.",
    "Holds new replies back until they are asked for, so the text you are reading does not move, and tells you about them again if you post without having read them.",
    "Quotes a whole post or the words you select, several in one reply, each linked to where it came from.",
    "Lets the asker, or a moderator, mark what fixed it and take it back when the fault returns.",
    "Leaves a stub where a post was hidden, with who hid it and why, and undoes it completely, the answer it was included. A reported post stays readable with a warning on it, and out of the search until somebody has looked.",
    "Gives every thread and every post an address, so Back, reload and a shared link work without a router.",
  ],
  states: [
    { state: "Searching", moves: "The machine goes to outline and the culprits light up", timing: "200ms" },
    { state: "Nothing found", moves: "An empty outline, and a way to ask with the title filled in", timing: "at once" },
    { state: "Answer marked", moves: "Back to the top of the thread, where the part lights up", timing: "200ms" },
    { state: "New reply", moves: "A button rises at the bottom of the thread", timing: "220ms" },
    { state: "Saving", moves: "A ring in the button that was pressed", timing: "until it is saved" },
    { state: "Refused", moves: "The message beside the button; the text stays", timing: "at once" },
    { state: "Reduced motion", moves: "Parts change at once, scrolling jumps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "quote-reply", title: "Quote Reply", note: "Installed with it. Quoting by selecting words." },
    { slug: "relative-time", title: "Relative Time", note: "Installed with it. How long ago something was said." },
    { slug: "mention-input", title: "Mention Input", note: "To call somebody into a thread by name." },
    { slug: "help-center", title: "Help Center", note: "When the answers are written by you, not by the members." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The tags on the machine are a toolbar: one Tab stop, arrow keys between parts, and each says its name and how often it was the cause. The same result is a sentence under the search, announced as it changes, so the drawing is never the only way to read it.",
        "Focus follows the work: to the new post after replying, to the verdict after marking an answer, to the first new reply when they are opened, and back to the button when a panel is closed.",
      ],
    },
    {
      title: "Behind it",
      paragraphs: [
        "`search` runs in the browser and is meant for some hundreds of threads. For more, run the same function on your server and pass what it finds.",
        "`apply` works on both sides. Check on the server who may mark, hide and close: the page only hides the buttons.",
        "The address after # is the page: a thread's id, or a thread and a post. Headings use Avenir Next Condensed where it is installed; set `--su-display` for a font of your own.",
      ],
    },
  ],
  whenToUse: ["The members share one thing with parts, and most faults have happened before.", "You want solved threads to add up to something a newcomer can use."],
  whenNotToUse: ["Comments under an article: use [Comment](/docs/comment).", "Support by your own team: start from [Support Inbox](/docs/template-support-inbox).", "Requests people vote on: use [Feature Voting](/docs/feature-voting)."],
};

export default meta;
