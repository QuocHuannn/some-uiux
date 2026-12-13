import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "gradebook",
  title: "Gradebook",
  description: "Students by assignments in one grid that works like a spreadsheet, with sticky headers, averages and CSV export.",
  section: "Blocks",
  category: "Education",
  usedFor: [
    "Entering and checking scores for a class",
    "End of term averages",
    "Exporting grades for a school system"
  ],
  examples: [
    {
      title: "Gradebook",
      controls: [
        "Heat"
      ],
      registry: [
        "gradebook"
      ],
    }
  ],
  registry: [
    "gradebook"
  ],
  props: [
    {
      rows: [
        {
          name: "students",
          type: "ClassStudent[]",
          description: "The rows, in the order shown."
        },
        {
          name: "assignments",
          type: "Assignment[]",
          description: "The columns: id, title, max marks, and optionally topic and date."
        },
        {
          name: "book",
          type: "ScoreBook",
          description: "Points per student per assignment. Missing or null is not graded."
        },
        {
          name: "onScoreChange",
          type: "(studentId, assignmentId, value | null) => void",
          description: "Fired when a cell is committed or cleared. Update `book` from it."
        },
        {
          name: "onExport",
          type: "(csv, filename) => void",
          default: "download",
          description: "Fired by Export CSV. Leave it out to download the file."
        },
        {
          name: "readOnly",
          type: "boolean",
          default: "false",
          description: "Keyboard movement only, no editing."
        },
        {
          name: "visibleRows",
          type: "number",
          default: "10",
          description: "Rows in view before the grid scrolls. The box is cut at a whole row."
        },
        {
          name: "heat",
          type: "boolean",
          default: "false",
          description: "Tint each score with the accent, up to about 18%. Off: plain cells."
        },
        {
          name: "passMark",
          type: "number",
          default: "50",
          description: "A score under this percent is written in the error colour and read as below the pass mark."
        }
      ]
    }
  ],
  handles: [
    "Works like a spreadsheet: arrows, Home, End, Page Up and Page Down move; Enter, F2 or typing edits; Esc cancels; Delete clears.",
    "Takes 8.5 as points or 85% as a percent, and refuses anything that is not a score, with the reason spoken and shown.",
    "Keeps the student names and the headers in view while the grid scrolls, in both directions.",
    "Scrolls inside its own box: on a phone the grid moves sideways and the page does not.",
    "Averages each student and each assignment by percent, so a 10 mark quiz and a 30 mark project weigh the same. An empty cell is not graded, never a zero.",
    "Writes a score under the pass mark in the error colour and reads it as below the pass mark; an empty cell is a muted dash. An optional heat tint shades scores by percent."
  ],
  states: [
    {
      state: "Cell committed",
      moves: "The colour moves to the new score and the averages update",
      timing: "120ms, ease-out"
    },
    {
      state: "Invalid score",
      moves: "The cell stays open, turns red and says why",
      timing: "0ms"
    },
    {
      state: "Reduced motion",
      moves: "Tints change with no fade",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "class-roster",
      title: "Class roster",
      note: "Who is in the room today."
    },
    {
      slug: "student-progress",
      title: "Student progress",
      note: "One row of the grid, over time."
    },
    {
      slug: "heatmap",
      title: "Heatmap",
      note: "The grid's keyboard model and colours."
    }
  ],
  notes: [],
  whenToUse: [
    "Entering scores for a class by keyboard, like a spreadsheet.",
    "End of term averages and an export for the school system."
  ],
  whenNotToUse: [
    "One student over time: use [Student Progress](/docs/student-progress).",
    "A read-only grid of numbers: use [Heatmap](/docs/heatmap)."
  ]
};

export default meta;
