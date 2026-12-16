import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-help-articles",
  title: "Help Articles",
  description:
    "Where a support team writes and looks after its help center, on the App Shell. Articles sit in their collections with a status filter and a search that needs every word, and you change their order by dragging or with Alt and the arrow keys. Pick one and you are editing it: title, summary and sections are fields that read like the page, sections move up and down or go, and changes save themselves. Publish, unpublish or ask for a review from the header. An insights panel shows a month of views you can read day by day, the helpful votes, the searches that bring readers in, who may read it and how often to check it. Two more pages hold the reader searches that came back empty, which you can turn into drafts, and the comments readers left for you to resolve. Moves offer Undo.",
  section: "Templates",
  category: "Docs sites",
  usedFor: ["Writing and maintaining support articles for a product", "Keeping articles current with their traffic, votes and reader comments in view", "Turning searches with no answer into drafts"],
  examples: [
    { title: "Help Articles", controls: [], registry: ["template-help-articles"] },
    { title: "Missing answers", controls: [], registry: ["template-help-articles"] },
  ],
  registry: ["template-help-articles"],
  props: [
    {
      rows: [
        { name: "articles", type: "HelpArticle[]", default: "nine sample articles", description: "{ id, title, collection, status, summary, sections, author, edited, audience, reviewEvery, views, helpful, unhelpful, searches }. status: live, draft or review; sections: { id, heading, body }; views: 30 daily counts, oldest first. Within a collection, array order is reading order." },
        { name: "collections", type: "HelpCollection[]", default: "four collections", description: "{ id, name }, in sidebar order." },
        { name: "missed / notes", type: "MissedSearch[] / ReaderNote[]", default: "five searches / five comments", description: "Searches with no result: { id, query, count, collection }. Comments: { id, article, name, helpful, text, when, resolved }." },
        { name: "product / author", type: "string", default: '"Voltlane" / "Mira Lindqvist"', description: "The product the help center is for; the person writing (new drafts are theirs)." },
        { name: "defaultPage / defaultArticle", type: '"articles" | "missing" | "comments" / string', default: '"articles" / first article', description: "Where it opens. With defaultArticle a phone starts in the editor." },
        { name: "onArticleChange / onReorder", type: "(article) => void / (collection, ids) => void", description: "The whole article after each edit or status change; a collection's ids after a move." },
        { name: "layout", type: '"fill" | "page"', default: '"fill"', description: "fill: fills its parent, which needs a height. page: one viewport tall under a sticky topbar." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a screen shown inside another page: no second main landmark, and unique navigation labels." },
      ],
    },
  ],
  handles: [
    "Groups the article list by collection and searches titles, summaries and every section, keeping only articles that contain each word typed.",
    "Edits in place: fields that look like the published page until you hover or focus them, sections you reorder with their arrow buttons or remove, and a Saving… / Saved note in the header.",
    "Publishes and unpublishes from one fixed-width button, with Undo, and moves drafts in and out of review.",
    "Reorders articles inside their collection by dragging or with Alt + Up / Down, and reports the new order through onReorder.",
    "Shows a month of views as bars you can read with the arrow keys, the share of helpful votes, the searches that lead to the article, its audience and how often it should be checked.",
    "Turns a search that found nothing into a draft in the collection you pick, opened with focus on its title.",
    "Resolves and reopens reader comments, filtered to one article from its insights, with Undo.",
  ],
  states: [
    { state: "Open another article", moves: "The editor fades in once", timing: "180ms" },
    { state: "Resolve a comment or draft a search", moves: "Its row folds its height away; Undo opens it back", timing: "glide" },
    { state: "Drag an article", moves: "It lifts with a shadow while the others make room", timing: "none" },
    { state: "Reduced motion", moves: "No fades or folds; every state still shows", timing: "0ms" },
  ],
  worksWith: [
    { slug: "help-center", title: "Help Center", note: "The reader side: a public help site for the articles you write here." },
    { slug: "app-shell", title: "App shell", note: "Installed with it. Pages and collections are its sidebar." },
    { slug: "segmented-control", title: "Segmented control", note: "Installed with it. Status, audience, review interval and the comment filter." },
    { slug: "toast", title: "Toast", note: "Installed with it. Undo for publishing, drafting and resolving." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "/ jumps to search from anywhere outside a field. In the article list, one Tab reaches it; Up, Down, Home and End move and open the article at once, Enter or Right puts you in its title, and Alt + Up / Down moves it within its collection.",
        "Escape in an editor field returns you to the article in the list (on a phone, Escape returns to the list). The views chart reads one day per Left or Right press.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Each collection is a labelled list of buttons, the open article carries aria-current, and the drag grip is for pointers only (Alt with the arrows does the same). Status always shows a glyph beside its word.",
        "Every editor field has a label naming its section. Publishing, moves, drafts and resolved comments are read once from a polite live region and offer Undo in a toast.",
        "When a comment leaves the list, focus goes to the Resolve button of the next one (or the empty message); a new draft opens with focus in its title; removing a section moves focus to the neighbouring section's heading; a section moved to the top or bottom keeps focus on the arrow that can still move it.",
      ],
    },
  ],
  whenToUse: ["A team that writes help articles and wants their traffic, votes and reader comments next to the text."],
  whenNotToUse: ["The public help site readers browse: use [Help Center](/docs/help-center).", "Long product docs with navigation and versions: use [Docs Site](/docs/template-docs-site)."],
};

export default meta;
