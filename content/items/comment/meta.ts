import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "comment",
  title: "Comment",
  description: "Comments for any page: a comment with mentions, links and an edited mark, a hover bar to react, reply or do more, a thread that folds older replies and marks what is new, resolve and reopen, and a composer that mentions people and agents with @.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Comments on a task",
    "Review threads",
    "Feedback on a doc",
    "Questions for an agent",
    "Activity side panels"
  ],
  examples: [
    {
      title: "Comment",
      controls: [
        "Show",
        "Thread Resolved Empty Loading"
      ],
      registry: [
        "comment"
      ],
    },
    {
      title: "One comment",
      controls: [],
      registry: [
        "comment"
      ],
    },
    {
      title: "Composer with @mentions",
      controls: [],
      registry: [
        "comment"
      ],
    },
    {
      title: "Reactions",
      controls: [],
      registry: [
        "comment"
      ],
    }
  ],
  registry: [
    "comment"
  ],
  props: [
    {
      title: "CommentThread",
      rows: [
        { name: "comments", type: "CommentData[]", description: "The first comment, then the replies, oldest first. Each { id, author, time, at?, body, edited?, reactions? }: time is the text people read (\"09:12\", \"Jan 18\"), at the ms that places the unread divider. body uses @[Name](id) for mentions, [text](url) for links and [1] for citations." },
        { name: "title / actions", type: "ReactNode", description: "A line on top saying what the thread is about, and header actions next to Resolve." },
        { name: "me", type: "string", description: "The viewer's id: Edit and Delete show on their own comments, and their replies never count as new." },
        { name: "lastReadAt", type: "number", description: "Comments after this time (ms) by others sit under a \"N new\" divider and never fold away." },
        { name: "keep", type: "number", default: "3", description: "Replies that show before older ones fold into \"Show N more replies\"." },
        { name: "people / onMention", type: "CommentAuthor[] / (id) => void", description: "People and agents for the @ picker; an agent has kind \"agent\", an icon and a role. onMention makes mentions clickable." },
        { name: "resolved / onResolve / resolvedBy / resolvedNote", type: "boolean / (resolved) => void / string / ReactNode", description: "Shows Resolve, and the collapsed line (\"by Ana, Dec 10\") with Reopen and an optional summary." },
        { name: "onReply / onAttach", type: "(body, attachments) => void | Promise", description: "Shows the reply box. Return a promise to keep Send busy; a rejection keeps the text with an error. onAttach adds a paper clip." },
        { name: "onReact / onEdit / onDelete", type: "(commentId, ...) => void | Promise", description: "Each shows its action in the hover bar or the more menu. A promise from edit or delete keeps it busy and shows a rejection." },
        { name: "canEdit / canDelete / confirmDelete / onConfirmDelete", type: "(comment) => boolean / boolean", description: "Who may edit or delete (default: the author), and an inline or your own confirm before deleting." },
        { name: "renderBody / commentLabel / renderComment", type: "functions", description: "Draw a body yourself (Markdown, chips), name each comment for screen readers, or draw a whole comment (an agent reply with sources); item() gives the default with extra props." },
        { name: "renderComposer / footer / emptyText / bare", type: "", description: "Your own reply box, something under the last comment (a streaming reply), the line shown with no comments, and no card around it." },
      ],
    },
    {
      title: "Parts",
      rows: [
        { name: "CommentItem", type: "{ comment, me?, onReact?, onReply?, onEdit?, onDelete?, more?, badge?, active?, children? }", description: "One comment with its hover bar, edited in place." },
        { name: "CommentComposer", type: "{ onSubmit, onCancel?, people?, initial?, placeholder?, onAttach?, maxRows? }", description: "The box on its own: @ opens the picker, Cmd+Enter sends, Esc cancels." },
        { name: "CommentReactions / CommentBody / CommentAvatar / AuthorName", type: "", description: "The pieces a comment is drawn from, for your own layouts." },
        { name: "CommentEmpty / CommentSkeleton", type: "", description: "The empty and loading states." },
        { name: "toggleReaction / parseBody / plainBody", type: "functions", description: "Pure helpers: flip the viewer's reaction, split a body into parts, or read it as plain text." },
      ],
    },
  ],
  handles: [
    "Reads mentions, links and citation markers out of a plain body string, so you store text, not markup.",
    "Folds older replies into one row that names who wrote them, and never folds away what the person has not read.",
    "Puts a \"2 new\" divider before the first reply someone else wrote since the person last read the thread.",
    "Opens a picker of people and agents on @, filtered as you type, picked with arrows and Enter, and stores the pick as a mention.",
    "Sends on Cmd+Enter, edits in place with Esc to cancel, and keeps the hover actions (react, reply, more) reachable by keyboard and on touch.",
    "Keeps a failed send, edit or delete in place with the reason, so nothing typed is lost.",
    "Resolves a thread to one line with who and when, and reopens it; the comments stay one click away."
  ],
  states: [
    {
      state: "First render",
      moves: "Comments sit in place; nothing plays",
      timing: "none"
    },
    {
      state: "Hover or focus a comment",
      moves: "The row tints and its action bar fades in",
      timing: "120ms ease out"
    },
    {
      state: "New reply",
      moves: "The row slides in under the last one",
      timing: "180ms ease out"
    },
    {
      state: "Show more replies, show resolved comments",
      moves: "The rows unfold",
      timing: "180ms ease out"
    },
    {
      state: "Reduced motion",
      moves: "Rows and bars appear at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "avatar",
      title: "Avatar",
      note: "The faces, with initials when a photo fails."
    },
    {
      slug: "agent-comment-thread",
      title: "Agent Comment Thread",
      note: "Agents that answer in the thread, with sources."
    },
    {
      slug: "anchored-comments",
      title: "Anchored Comments",
      note: "Threads pinned to text in a document."
    },
    {
      slug: "task-detail",
      title: "Task Detail",
      note: "Put a thread in its Comments tab."
    },
    {
      slug: "message-actions",
      title: "Message Actions",
      note: "The action bar under an assistant message."
    }
  ],
  notes: [],
  whenToUse: [
    "Comments on a task, a doc or a design, where people reply, mention each other and agents, react and resolve.",
    "A side panel or tab of discussion that needs unread, folding and resolve without a chat app."
  ],
  whenNotToUse: [
    "A live conversation with an assistant: use [Chat Composer](/docs/chat-composer).",
    "An agent answering with sources in the thread: use [Agent Comment Thread](/docs/agent-comment-thread).",
    "Comments pinned to text in a document: use [Anchored Comments](/docs/anchored-comments)."
  ]
};

export default meta;
