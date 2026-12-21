import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-course-detail",
  title: "Course Detail",
  description:
    "A sales page for one course: the pitch on the left, enrolment in a rail on the right that sticks while you read. A drawn poster with a free lesson button and a fact row, about and skills, a syllabus that opens module by module with free preview lessons, the teacher, reviews you filter by star from the rating breakdown next to scored aspects, and a FAQ. The rail holds the price and sale, a self-paced or cohort start, a weekly pace slider that works out when you finish, and an enrolled state.",
  section: "Templates",
  category: "Commerce apps",
  usedFor: ["Online course and class pages", "Workshops, bootcamps and masterclasses", "Training programmes with cohorts", "Any offer with a curriculum and a buy panel", "Learning platforms' catalogue detail pages"],
  examples: [{ title: "Course Detail", controls: [], registry: ["template-course-detail"] }],
  registry: ["template-course-detail"],
  props: [
    {
      rows: [
        { name: "course", type: "Course", default: "a made-up watercolour course", description: "Every word and number: title, tagline, level, languages, price and sale price, about, skills, modules with lessons (minutes, free preview), total hours, what is included, the teacher, rating counts, aspects, reviews, FAQs and cohorts with seats left." },
        { name: "onEnroll", type: "(choice) => void | Promise<void>", description: "Called by Enrol with { mode: \"self-paced\", hoursPerWeek } or { mode: \"cohort\", cohortId }. The button spins while it runs; then the rail turns into an enrolled card. If it rejects, the rail stays and shows the error message above Enrol." },
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the rail sticks to it. fill: it fills its parent and scrolls inside." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a page inside another page: no main landmark of its own, and unique landmark names." },
        { name: "Data", type: "course-detail-data.ts", description: "COURSE, TODAY (the demo's date for the finish maths) and the helpers. Replace COURSE with yours." },
      ],
    },
  ],
  handles: [
    "Puts the enrol rail beside the content from 60rem of the page's own width, sticking while the content scrolls; narrower, the rail follows the course head so the price comes early on a phone.",
    "Works out the weeks and the finish date from the total hours and a weekly pace of 1 to 8 hours, and lists cohorts with seats left, full ones disabled.",
    "Opens the first module and moves focus to it from Watch a free lesson, and opens or closes every module at once with Expand all.",
    "Filters the written reviews by star from the rating breakdown, says how many match, and shows three reviews until you ask for all.",
    "Enrols with a loading state, then shows what was chosen; focus moves to the enrolled card, and back to Enrol when you change your start.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves; the page paints as it is", timing: "none" },
    { state: "Open a module or a question", moves: "The panel folds open", timing: "180ms, ease out" },
    { state: "Watch a free lesson", moves: "The page scrolls to the syllabus", timing: "smooth scroll; instant with reduced motion" },
    { state: "Rating breakdown", moves: "Bars grow from zero the first time they scroll into view", timing: "as Rating" },
  ],
  worksWith: [
    { slug: "accordion", title: "Accordion", note: "The syllabus and the FAQ." },
    { slug: "rating", title: "Rating", note: "Stars and the breakdown that filters reviews." },
    { slug: "slider", title: "Slider", note: "The weekly pace." },
    { slug: "radio-group", title: "Radio Group", note: "Cohort start dates." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every section has a heading, and the rail is a named complementary region. The pace readout and the review count are live, so changes are read out. The poster is decorative; its button names what it does.",
        "Prices read as \"was\" for the struck-out sale price, and the cohort list says seats left in words.",
      ],
    },
  ],
  whenToUse: ["Selling one course, class or workshop that has a curriculum and a start date or pace.", "A catalogue's detail page where people decide and buy on the same screen."],
  whenNotToUse: [
    "Taking a course after buying it (lessons, progress): this page only sells it.",
    "A shop item without a curriculum: use [Product Catalog](/docs/template-product-catalog).",
  ],
};

export default meta;
