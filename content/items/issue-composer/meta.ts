import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "issue-composer",
  "title": "Issue Composer",
  "description": "A New issue dialog that keeps up with you: a large title, a rich description, a row of property pills, acceptance criteria, a draft kept as you type, Create more, and Cmd or Ctrl + Enter. The same fields come as a compact form for a popover.",
  "section": "Blocks",
  "category": "Workspace",
  "usedFor": [
    "New issue",
    "Action items to issues",
    "Bug reports",
    "Feature requests",
    "Support escalations"
  ],
  "examples": [
    {
      "title": "Issue Composer",
      "controls": [
        "Keep the draft",
        "Criteria"
      ],
      "registry": [
        "issue-composer"
      ],
    },
    {
      "title": "In a popover: an action item to an issue",
      "controls": [],
      "registry": [
        "issue-composer"
      ],
    }
  ],
  "registry": [
    "issue-composer"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "open / onOpenChange",
          "type": "boolean / (open) => void",
          "description": "The dialog. Closing with something typed asks first, unless the draft is kept."
        },
        {
          "name": "onCreate",
          "type": "(draft, { createMore }) => void | { id } | Promise",
          "description": "Creates the issue: the title is trimmed and empty criteria are dropped. A promise shows the button busy, a rejection shows its message."
        },
        {
          "name": "value / onChange / defaultValue",
          "type": "IssueDraft / Partial<IssueDraft>",
          "description": "The draft, controlled, or where a fresh one starts (a status, the project).",
          "default": "empty"
        },
        {
          "name": "statuses / priorities",
          "type": "PillOption[]",
          "description": "The options of those pills. Default: Backlog to Canceled with rings, Urgent to No priority with bars.",
          "default": "built in"
        },
        {
          "name": "people / labels / projects",
          "type": "PillOption[] / string[] / PillOption[]",
          "description": "Assignees, known labels (new ones can be created), and the header's project picker."
        },
        {
          "name": "fields",
          "type": "(\"status\" | \"priority\" | \"assignee\" | \"labels\" | \"due\")[]",
          "description": "Which pills show, in order.",
          "default": "all"
        },
        {
          "name": "criteria",
          "type": "boolean",
          "description": "The acceptance criteria checklist.",
          "default": "true"
        },
        {
          "name": "description",
          "type": "\"rich\" | \"plain\" | false",
          "description": "The rich editor (Markdown), a textarea, or none.",
          "default": "\"rich\""
        },
        {
          "name": "draftKey",
          "type": "string",
          "description": "Keep the draft in localStorage under this key as you type and bring it back on open. Storage that refuses is ignored."
        },
        {
          "name": "createMore / defaultCreateMore / onCreateMoreChange",
          "type": "boolean",
          "description": "The footer switch. keepOnCreateMore picks the fields kept (default status, priority, labels, project).",
          "default": "false"
        },
        {
          "name": "mentions / onUploadImage",
          "type": "RichMentions / (file, signal) => Promise<{ src }>",
          "description": "@ mentions and pasted or dropped images in the description."
        },
        {
          "name": "title / notice / now",
          "type": "string / ReactNode / Date",
          "description": "The header's words, a note of your own in the footer, and today for the due date.",
          "default": "\"New issue\""
        },
        {
          "name": "IssueComposerForm",
          "type": "value, onChange, onSubmit, size, context, titleRef ...",
          "description": "The fields alone. size=\"compact\" for a popover; context is a line under the title."
        },
        {
          "name": "CriteriaChecklist",
          "type": "{ value, onChange, legend? }",
          "description": "The checklist alone."
        }
      ]
    }
  ],
  "handles": [
    "Writes a new issue in one place: a large title, a rich description with Markdown out, one row of property pills, and acceptance criteria.",
    "Creates with Cmd or Ctrl + Enter from anywhere inside, without a stray line break in the description; Enter in the title moves on to the description.",
    "Keeps the draft in the browser as you type with draftKey, brings it back on the next open, and offers Start over.",
    "Create more keeps the dialog open with the status, priority, labels and project, and says which issue it just made.",
    "Asks before throwing away what was typed when there is no kept draft; shows a failed create without losing anything.",
    "Comes as a compact form too, for a popover that turns an action item or a comment into an issue."
  ],
  "states": [
    {
      "state": "First render",
      "moves": "Nothing moves",
      "timing": "none"
    },
    {
      "state": "Open and close",
      "moves": "The dialog fades in from 4px below, a bottom sheet on phones",
      "timing": "180ms in, 120ms out, ease out"
    },
    {
      "state": "Creating",
      "moves": "The button shows it is busy; the fields are read only",
      "timing": "until onCreate settles"
    },
    {
      "state": "Create more",
      "moves": "The fields clear in place, focus goes back to the title",
      "timing": "none"
    },
    {
      "state": "Reduced motion",
      "moves": "The dialog appears at once",
      "timing": "0ms"
    }
  ],
  "worksWith": [
    {
      "slug": "pill-picker",
      "title": "Pill Picker",
      "note": "Every property pill."
    },
    {
      "slug": "rich-editor",
      "title": "Rich Editor",
      "note": "The description, with mentions and pasted images."
    },
    {
      "slug": "issue-chip",
      "title": "Issue Chip",
      "note": "Where the new issue shows up in a row."
    },
    {
      "slug": "dialog",
      "title": "Dialog",
      "note": "The modal around it."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "The dialog is named by its header; the fields are a labelled group, the pills a group named Properties, and each criterion row is named Criterion N.",
        "Focus starts in the title. Escape inside a pill's menu closes only the menu; Escape in the dialog closes it, or asks first when something would be lost.",
        "The Create more note and a restored draft are announced politely; a failed create is an alert.",
        "The shortcut is shown beside the button, so the button's name stays Create issue."
      ]
    }
  ],
  "whenToUse": [
    "A New issue dialog: title, rich description, property pills, acceptance criteria and Create more, with Cmd or Ctrl + Enter.",
    "Turning an action item or a comment into an issue from a small popover form."
  ],
  "whenNotToUse": [
    "Viewing or editing an issue that exists: use Task Detail.",
    "A board of issues by status: use Kanban Board."
  ]
};

export default meta;
