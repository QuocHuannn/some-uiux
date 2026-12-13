import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "student-progress",
  title: "Student Progress",
  description: "One student at a glance: their scores over time against the class, mastery by topic, and what to work on.",
  section: "Blocks",
  category: "Education",
  usedFor: [
    "A parent meeting or a one to one",
    "Spotting a topic that needs help",
    "A student's own progress page"
  ],
  examples: [
    {
      title: "Student Progress",
      controls: [],
      registry: [
        "student-progress"
      ],
    }
  ],
  registry: [
    "student-progress"
  ],
  props: [
    {
      rows: [
        {
          name: "student",
          type: "ClassStudent",
          description: "Who to show."
        },
        {
          name: "students",
          type: "ClassStudent[]",
          description: "The whole class, for the class average line."
        },
        {
          name: "assignments",
          type: "Assignment[]",
          description: "Give each a date (at) for the line and a topic for the heatmap."
        },
        {
          name: "book",
          type: "ScoreBook",
          description: "The same score book the gradebook edits."
        }
      ]
    }
  ],
  handles: [
    "Draws the student's scores over time against the class average, both as percents, so different mark totals compare.",
    "Shows mastery by topic and month as a heatmap; a month with no work is an empty cell, not a zero.",
    "Names the strongest topic and the one that needs work, from the same scores.",
    "Lists the latest scores against what the class got.",
    "Reads every number as text for a screen reader, through the chart and the heatmap's own tables."
  ],
  states: [
    {
      state: "Another student",
      moves: "The line eases to the new scores",
      timing: "280ms, ease-in-out"
    },
    {
      state: "One graded assignment",
      moves: "A note replaces the line",
      timing: "0ms"
    },
    {
      state: "Reduced motion",
      moves: "The line jumps to its new shape",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "gradebook",
      title: "Gradebook",
      note: "Where the scores are entered."
    },
    {
      slug: "chart",
      title: "Chart",
      note: "The line."
    },
    {
      slug: "heatmap",
      title: "Heatmap",
      note: "The topic grid."
    }
  ],
  notes: [],
  whenToUse: [
    "A parent meeting: the line, the weak topic and the latest scores on one screen.",
    "A student's own page showing how they are doing against the class."
  ],
  whenNotToUse: [
    "Editing scores: use [Gradebook](/docs/gradebook).",
    "Attendance and last active: use [Class Roster](/docs/class-roster)."
  ]
};

export default meta;
