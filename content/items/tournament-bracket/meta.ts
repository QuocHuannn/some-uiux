import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tournament-bracket",
  title: "Tournament Bracket",
  description: "A knockout bracket for any number of teams, with one chance or two. Point at a team to light its way through the rounds, enter a score and the winner moves on. It draws byes, a match for third place, games within a match and matches that are on now. On a phone it shows one round at a time.",
  section: "Components",
  category: "Data display",
  usedFor: ["Cups and club weekends", "Game nights and online tournaments", "A results page that follows the day"],
  examples: [
    { title: "Tournament Bracket", controls: [], registry: ["tournament-bracket"] },
    { title: "Two chances, best of three", controls: [], registry: ["tournament-bracket"] },
    { title: "Five teams, drawn by lot", controls: ["Draw again"], registry: ["tournament-bracket"] }
  ],
  registry: ["tournament-bracket"],
  props: [
    {
      title: "TournamentBracket",
      rows: [
        { name: "teams", type: "readonly BracketTeam[]", default: "required", description: "{ id, name, detail? }, best first. The best two can only meet in the final, and the best get the byes. Drawn by lot? Shuffle the list and turn showSeeds off." },
        { name: "label", type: "string", default: "required", description: "Names the bracket for screen readers." },
        { name: "format", type: "\"single\" | \"double\"", default: "\"single\"", description: "Double: a team is out after its second defeat." },
        { name: "thirdPlace / secondFinal", type: "boolean / boolean", default: "false / true", description: "Single: the beaten semi-finalists play for third. Double: a second final when the team from the lower side wins the first." },
        { name: "bestOf", type: "number | (match) => number", default: "1", description: "Games in a match. With 1 the score is points; with more it is entered game by game." },
        { name: "results / defaultResults", type: "Record<id, { a, b, games?, winner?, live? }>", default: "{}", description: "By match id. `winner` decides a level score, after penalties say; without it nobody moves on. `live` shows the score and moves nobody on." },
        { name: "onResultsChange", type: "(results, { match, result }) => void", description: "A result was entered, changed or taken back. Later results that no longer stand are already gone from `results`." },
        { name: "editable", type: "boolean", default: "true with onResultsChange", description: "Whether people can enter results." },
        { name: "schedule", type: "Record<id, string>", description: "A few words per match: a time, a court." },
        { name: "showSeeds", type: "boolean", default: "true", description: "The number before a name." },
        { name: "selected / defaultSelected / onSelect", type: "string | null / string | null / (id) => void", default: "- / null / -", description: "The team whose way stays lit." },
        { name: "view / className", type: "\"auto\" | \"tree\" | \"rounds\" / string", default: "\"auto\"", description: "Auto draws the tree from 640px of its own width." }
      ]
    },
    {
      title: "Helpers in tournament-bracket-utils.ts",
      rows: [
        { name: "buildBracket / resolveBracket", type: "(count, options) => Bracket / (bracket, teams, results) => BracketState", description: "The draw, and who plays whom with these results. Use them on the server for a list of matches or to check what was sent in." },
        { name: "applyResult / winnerOf / roundName", type: "functions", description: "Enter a result and drop what no longer stands; who went through; what a round is called." }
      ]
    },
    {
      title: "Match ids",
      rows: [
        { name: "W2-1, L3-2", type: "string", description: "Round and place on the upper and the lower side. With byes some places in the first round stay empty and their ids are skipped." },
        { name: "F, F2, T", type: "string", description: "The final, the second final, the match for third place." }
      ]
    }
  ],
  handles: [
    "Any number of teams from two up. With 5, 12 or 24 the best seeds skip the first round, and two byes never meet.",
    "Changing an early result that sends another team through takes out the later results it played no part in. The form says how many before you save.",
    "A level score asks who goes through. A best of several offers the next game until somebody has won enough.",
    "One stop for the Tab key: arrows move between teams and rounds, Enter keeps a team lit, Escape lets it go.",
    "On a phone it opens at the round being played. Swipe, press the arrows or pick a round from the list.",
    "No teams, or only one: it says so instead of drawing an empty tree."
  ],
  states: [
    { state: "Team pointed at", moves: "Its matches and lines light up and the others step back; where it may go next is dashed", timing: "180ms" },
    { state: "Winner moves on", moves: "The name settles into the next match", timing: "180ms, none with reduced motion" },
    { state: "Match on now", moves: "A red dot pulses beside Live", timing: "loop, still with reduced motion" }
  ],
  worksWith: [
    { slug: "leaderboard-rankings", title: "Leaderboard rankings", note: "For a league or the group stage before the knockout." },
    { slug: "event-calendar", title: "Event Calendar", note: "When and where the matches are." }
  ],
  notes: [{ title: "Finding a match id", paragraphs: ["buildBracket(teams.length, options).matches lists every match with its id, its number on the programme and where its two teams come from. Print it once when you fill in a schedule."] }],
  whenToUse: ["Knockout events where people ask who plays next.", "Two to about 64 teams."],
  whenNotToUse: ["Everyone plays everyone: a table of points is a [Leaderboard](/docs/leaderboard-rankings).", "A chain of command or a family: use an [Org Chart](/docs/org-chart)."]
};

export default meta;
