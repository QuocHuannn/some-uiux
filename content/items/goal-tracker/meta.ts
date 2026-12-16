import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "goal-tracker",
  title: "Goal Tracker",
  description:
    "One team's goals for a cycle in a card. Objectives open into their key results, each with an owner, how sure they are (a word with its own icon), and a bar from the start value to the target, so a cost or a wait that should fall works the same way as a number that should grow. Press a key result to check in right under it: type the new value and see the progress it would give, pick a confidence, add a note and save. The bar slides to its new place, the change appears beside the percentage and the objective follows a beat later. A switcher steps back to a closed cycle's final scores and ahead to next cycle's drafts.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["A team page with this cycle's objectives and key results", "The weekly check-in, done without leaving the page", "Looking back at last cycle's scores and ahead at the drafts"],
  examples: [
    { title: "Goal Tracker", controls: ["Demo", "Start over"], registry: ["goal-tracker", "button"] },
    { title: "Your check-in API", controls: ["Next save", "Saves Fails", "onCheckIn"], registry: ["goal-tracker", "segmented-control"] },
  ],
  registry: ["goal-tracker"],
  props: [
    {
      rows: [
        { name: "cycles", type: "GoalCycle[]", default: "an audiobook app's team", description: "Oldest first. A GoalCycle is { id, label, status: \"done\" | \"current\" | \"next\", detail?, objectives }. Only the current cycle takes check-ins; a done cycle shows final scores and a next cycle shows drafts. The card reads the array on mount and keeps its own copy afterwards, so saves change that copy." },
        { name: "GoalObjective", type: "{ id, title, owner: { name, avatar? }, keyResults }", description: "Averages its key results for progress, and their confidence levels for its own, rounded to the nearest level. Up to five per objective stays readable." },
        { name: "GoalKeyResult", type: "{ id, title, start, target, current, confidence, prefix?, unit?, decimals?, updated?, due? }", description: "start, target and current use whatever unit the number has; when the target is lower than where it started, the bar counts down. confidence is \"on-track\", \"at-risk\" or \"off-track\". updated is display text (\"2 days ago\"); due marks a result with no check-in this week, which the footer button opens in turn." },
        { name: "title", type: "string", default: '"Team goals"', description: "The card heading." },
        { name: "cycleId / defaultCycleId / onCycleChange", type: "string / string / (id) => void", default: "the current cycle", description: "The cycle shown, controlled or not." },
        { name: "defaultExpanded", type: "string[]", default: "the objective with the most results due", description: "Objective ids open at first." },
        { name: "onCheckIn", type: "(checkIn: GoalCheckIn, signal) => Promise<void> | void", description: "GoalCheckIn is { cycleId, keyResultId, objectiveId, value, confidence, note, previous: { value, confidence } }. The card updates once it resolves. A rejected Error keeps the form and shows its message with Retry; Cancel or Escape aborts the signal. Without it the save is simulated and the announcement says so." },
        { name: "autoPlay", type: "boolean", default: "true with the sample and no onCheckIn", description: "Acts out a sample check-in once, on first appearance. Any press, key or focus inside the card ends it. Never under reduced motion." },
        { name: "keyResultProgress / objectiveProgress / cycleProgress / formatGoalValue / parseGoalValue", type: "functions", description: "The maths and formatting the card uses, exported for your server or a summary elsewhere." },
      ],
    },
  ],
  handles: [
    "Progress from start to target in either direction, clamped to 0 to 100%; a result already past its target reads 100%",
    "The check-in opens in place under its key result and accepts the metric's own prefix, unit and thousands separators (\"$0.024\", \"1,450\", \"12 days\")",
    "A live line under the value says what it was, the target, and the progress the typed value would give",
    "A value that is not a number is flagged on the field and nothing is sent",
    "Saving keeps the form readable but locked; a failure keeps every value and turns Save into Retry on the same button",
    "After a save the change shows beside the percentage for a few seconds (\"−3 days\", \"+0.7%\") and the footer counts the results still due",
    "Long objective and result titles wrap onto two lines; numbers and bars keep a fixed column",
  ],
  states: [
    { state: "First view", moves: "Bars fill and percentages count up once", timing: "560ms" },
    { state: "Check-in open", moves: "The form folds open under the result; focus goes to the value with it selected", timing: "glide" },
    { state: "Saved", moves: "Result bar slides, the objective bar follows, the change fades in and out", timing: "560ms, objective 140ms later, change 2.8s" },
    { state: "Failed", moves: "Message beside the buttons, Retry on the same button", timing: "instant" },
    { state: "Cycle switch", moves: "The list slides 8px from the side you moved toward and fades in", timing: "220ms" },
    { state: "Reduced motion", moves: "No fill travel, counting, slide or demo; every state, change and announcement stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "goal-rings", title: "Goal Rings", note: "A compact summary of a few goals for a dashboard corner." },
    { slug: "milestone-track", title: "Milestone Track", note: "The project milestones behind an objective." },
    { slug: "activity-feed", title: "Activity Feed", note: "Where the team's check-ins can be listed afterwards." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by its heading. Each objective is a disclosure button inside a heading; its key results unmount when it closes, so focus never lands on something hidden. Each key result is a button whose name carries the value, the target, the percentage, the confidence and whether a check-in is due, so nobody has to read the bar.",
        "Each confidence pairs a word with an icon. The check-in is a named form: the value field is described by the line under it and by any error, the confidence is a radio group moved with the arrow keys, Enter in the value or Ctrl/Cmd + Enter anywhere saves, and Escape anywhere in the card cancels.",
        "Focus follows the work: opening a check-in focuses the value, Cancel, Escape and a successful save return to the key result, and Retry is the Save button itself. If the cycle changes under the reader's focus, focus goes to the cycle switcher.",
        "A polite region speaks saves with the new value, the progress, the objective's new total and, when no handler is wired, that nothing was stored. Errors use the form's alert. The scripted demo says nothing.",
      ],
    },
  ],
  whenToUse: ["Showing what a team is aiming for this cycle, who owns each part and how sure they feel.", "A short weekly update typed right where the numbers are."],
  whenNotToUse: [
    "One number to explain and drill into: use [KPI Drilldown](/docs/kpi-drilldown).",
    "Work items with due days and people on them: use [Kanban Board](/docs/kanban-board) or [Gantt Timeline](/docs/gantt-timeline).",
    "A glanceable ring per goal: use [Goal Rings](/docs/goal-rings).",
  ],
};

export default meta;
