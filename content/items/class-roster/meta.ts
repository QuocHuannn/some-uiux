import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "class-roster",
  title: "Class Roster",
  description: "The teacher's list of a class: search, today's attendance in one press, the average so far and when each student was last active.",
  section: "Blocks",
  category: "Education",
  usedFor: [
    "A teacher's start-of-lesson screen",
    "Taking attendance",
    "Finding who has gone quiet"
  ],
  examples: [
    {
      title: "Class Roster",
      controls: [],
      registry: [
        "class-roster"
      ],
    }
  ],
  registry: [
    "class-roster"
  ],
  props: [
    {
      rows: [
        {
          name: "students",
          type: "RosterStudent[]",
          description: "id, name, and optionally email, lastActiveMs and average (0 to 100)."
        },
        {
          name: "attendance",
          type: "Record<string, Attendance>",
          description: "Today's status by student id. A student with none shows Not marked."
        },
        {
          name: "onAttendanceChange",
          type: "(id, next) => void",
          description: "Fired when the chip is pressed with the next status. Leave it out for a read-only chip."
        },
        {
          name: "onSelectStudent",
          type: "(id) => void",
          description: "Makes rows clickable."
        },
        {
          name: "onMarkAllPresent",
          type: "() => void",
          description: "Shows Mark all present while anyone is unmarked."
        },
        {
          name: "now",
          type: "number",
          default: "real time",
          description: "The clock for the last-active column. Pass a fixed value in tests and docs."
        },
        {
          name: "pageSize",
          type: "number | false",
          default: "false",
          description: "Rows per page, or one scrolling list."
        }
      ]
    }
  ],
  handles: [
    "Searches by name or email as you type, and sorts by any column.",
    "Cycles today's status with one press: Present, Late, Absent, Excused. The summary line counts the room as it changes.",
    "Shows the running average and when each student was last active, as words that stay correct while the page is open.",
    "Marks every student who is not marked yet as present in one press.",
    "Builds on the data table, so keyboard, sorting and long lists work the same way."
  ],
  states: [
    {
      state: "Status pressed",
      moves: "The chip changes colour and the room count ticks",
      timing: "120ms, ease-out"
    },
    {
      state: "Search typed",
      moves: "Rows that do not match leave at once",
      timing: "0ms"
    },
    {
      state: "Reduced motion",
      moves: "Colours change with no fade",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "gradebook",
      title: "Gradebook",
      note: "The same class as a grid of scores."
    },
    {
      slug: "student-progress",
      title: "Student progress",
      note: "Open a student from a row."
    },
    {
      slug: "data-table",
      title: "Data table",
      note: "What the roster is built on."
    }
  ],
  notes: [],
  whenToUse: [
    "The start of a lesson: who is here, who is late, who has gone quiet.",
    "A class list that opens a student when a row is clicked."
  ],
  whenNotToUse: [
    "Entering or reading scores: use [Gradebook](/docs/gradebook).",
    "A table of anything else: use [Data Table](/docs/data-table)."
  ]
};

export default meta;
