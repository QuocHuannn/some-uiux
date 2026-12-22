import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-learning-app",
  title: "Learning App",
  description:
    "What a learner opens after buying the course: birdsong by ear, twelve garden birds in six mornings. Progress is a dawn chorus you can play, a score with a lane per bird where the ones you have learnt are inked in and sing. The home picks up where you stopped; a lesson introduces two birds that get mixed up and asks about them in five ways, each one checked; a wrong answer puts both songs side by side and says what sets them apart, comes back at the end and waits in a list. The songs are drawn and sung from the same data, so every question also works with the sound off; they are simplified for teaching, and the app says so where they are played. Mist by day, the hour before sunrise at night.",
  section: "Templates",
  category: "Commerce apps",
  usedFor: ["The learner's side of a paid or free course", "Ear training, bird calls, music intervals: anything learnt by telling two sounds apart", "A short daily lesson with a streak and a review list", "A quiz with several kinds of question that explains its answers"],
  examples: [
    { title: "Learning app", controls: [], registry: ["template-learning-app"] },
    { title: "The last morning, sound off", controls: [], registry: ["template-learning-app"] },
  ],
  registry: ["template-learning-app"],
  props: [
    {
      rows: [
        { name: "course", type: "Course", default: "twelve garden birds in six lessons", description: "Title, time of sunrise, birds and lessons. A bird has a name, a drawing, a song as strokes of pitch over time, what to listen for and when it starts to sing; a lesson has two birds and what sets them apart." },
        { name: "defaultProgress", type: "Progress | (today) => Progress", default: "a new learner", description: "Finished lessons, the place in an unfinished one, the review list, the days practised, the last answers per bird and the day of the last new lesson. Pass what you saved through `readProgress` first if you do not trust it; the app does the same." },
        { name: "onProgress", type: "(progress) => void", description: "Called after every step, answer and finished lesson, and after starting over. Save it to the learner's account here." },
        { name: "storageKey", type: "string", description: "Keeps progress in this browser under this name and picks it up on the next visit. A blocked or full storage is ignored, and damaged or outdated parts are left out." },
        { name: "defaultMuted", type: "boolean", default: "false", description: "Starts with the sound off. Songs are then drawn wherever they would have been played." },
        { name: "today", type: "string", default: "the visitor's date, after mount", description: "Freezes the ISO date, for tests and screenshots." },
        { name: "course.words", type: "Partial<CourseWords>", default: "COURSE_WORDS", description: "Every label and sentence the app adds around your data." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the root. Headings use the system's book face; set `--su-display` for a font of your own." },
        { name: "Rules", type: "lesson-utils.ts", description: "lessonSteps, ask, isRight, afterAnswer, afterFinish, readProgress and streakOf, without React: what a lesson asks and what an answer changes." },
      ],
    },
  ],
  handles: [
    "Opens on this morning's lesson and says at which step you stopped; leaving a lesson keeps the place, and with a storage key so does closing the tab.",
    "Plays the learner's own chorus: each bird that is learnt sings from the time it starts before sunrise, with a playhead over the score.",
    "Asks in five ways and checks each: name the singer, find the picture of a song, put its phrases in order, set its notes high or low, and mark where a bird sings in a row of four.",
    "Answers a mistake with the two songs on the same scale, each with its own play button, the telling part marked, and the difference in words.",
    "Brings a missed question back at the end of the lesson with its answers moved, and keeps it on a review list until it is answered right there.",
    "Updates the streak, the week, each bird's last answers and the score from what was done, and offers tomorrow's lesson once today's is finished.",
    "Ends: when the last pair joins, the whole chorus plays, and the course can be started over without losing the streak.",
  ],
  states: [
    { state: "First render", moves: "An empty score; progress and the date are read after mount", timing: "after mount" },
    { state: "Playing", moves: "A playhead crosses the score or the song, and the birds open their bills", timing: "the length of the song" },
    { state: "Song heard for the first time", moves: "Its picture appears behind the playhead", timing: "as it sings" },
    { state: "Checked", moves: "The right answer is outlined and ticked, a wrong one crossed, and the explanation opens under it", timing: "at once" },
    { state: "Lesson finished", moves: "The two new lanes ink themselves in from left to right", timing: "2.4s" },
    { state: "Sound off, or no Web Audio", moves: "Songs are drawn at once and the questions change their wording", timing: "at once" },
    { state: "Reduced motion", moves: "No playhead and no moving bills; pictures are shown whole", timing: "0ms" },
  ],
  worksWith: [
    { slug: "sortable", title: "Sortable", note: "Installed with it. The phrases of a song, by drag or keyboard." },
    { slug: "streak-card", title: "Streak Card", note: "Installed with it. The run in the header." },
    { slug: "streak-calendar", title: "Streak Calendar", note: "Installed with it. This week's mornings." },
    { slug: "responsive-dialog", title: "Responsive Dialog", note: "Installed with it. One bird's page: a dialog, or a drawer on phones." },
    { slug: "confirm-popover", title: "Confirm Popover", note: "Installed with it. Starting the course over." },
    { slug: "template-course-detail", title: "Course Detail", note: "The page that sells the course, before this one." },
  ],
  notes: [
    {
      title: "Songs as data",
      paragraphs: [
        "A song is a list of strokes: when a note starts, how long it lasts and the pitches it slides through, in kHz. The sonogram draws them and one oscillator per song sings them, so there are no audio files and the picture is always right. They are simplified for teaching, written from general knowledge of each bird and not checked against recordings: have somebody who knows them listen before you teach with them. The app tells the learner they are simplified, on the home, where a bird is met and on each bird's page (`words.simplified`). To use recordings, keep the strokes for the pictures and play your file in singer.ts.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Nothing needs hearing: with the sound off each question shows or describes the song. Nothing needs dragging either: pieces are picked up with Space and moved with the arrow keys, and the notes of a tune are toggle buttons.",
        "Sound starts only after a press, one song at a time, and stops when the sound is turned off, the lesson is left or the tab is hidden.",
        "Each step puts the focus on its question, and what was right or wrong is announced and written, not only coloured.",
      ],
    },
  ],
  whenToUse: ["The app behind a course, where the learner comes back for a few minutes a day.", "Teaching people to tell similar things apart, with proof that they can."],
  whenNotToUse: ["Selling the course: start from [Course Detail](/docs/template-course-detail).", "One quiz inside another page: use [Quiz Player](/docs/quiz-player)."],
};

export default meta;
