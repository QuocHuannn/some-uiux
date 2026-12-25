/** @registry part-of="template-course-detail" */
/**
 * Data and pure helpers for the Course Detail page: one made-up watercolour course, its syllabus, teacher, reviews
 * and start options, and the pace maths. Replace COURSE with yours; the page reads nothing else.
 */

import { dateText } from "@/lib/some-uiux/utils";

export interface Lesson {
  title: string;
  minutes: number;
  /** Watchable before buying. */
  preview?: boolean;
}

export interface Module {
  id: string;
  title: string;
  lessons: Lesson[];
}

export interface Review {
  id: string;
  name: string;
  score: number;
  when: string;
  text: string;
}

export interface Cohort {
  id: string;
  /** ISO date of the first session. */
  starts: string;
  /** When the weekly live critique runs, e.g. "Mondays at 19:00 UTC+7". */
  detail: string;
  seatsLeft: number;
}

export interface Course {
  title: string;
  tagline: string;
  category: string;
  level: string;
  languages: string;
  price: number;
  /** The price before the sale; left out, no sale is shown. */
  wasPrice?: number;
  currency: string;
  about: string[];
  skills: string[];
  modules: Module[];
  /** Hours of work in total, video and practice, for the pace maths. */
  hours: number;
  includes: string[];
  teacher: { name: string; role: string; bio: string; facts: string[] };
  /** Ratings by score, one to five stars. */
  ratingCounts: [number, number, number, number, number];
  aspects: { label: string; score: number }[];
  reviews: Review[];
  faqs: { q: string; a: string }[];
  cohorts: Cohort[];
}

// Adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/course-detail/page.tsx @ a934e92.

/** The day the demo treats as today, so the finish date renders the same everywhere. */
export const TODAY = "2026-12-22";

export const COURSE: Course = {
  title: "Watercolour Landscapes",
  tagline: "From a first flat wash to a finished painting you would frame, in six weeks of short lessons.",
  category: "Art and design",
  level: "Beginner",
  languages: "English, Vietnamese subtitles",
  price: 64,
  wasPrice: 90,
  currency: "USD",
  about: [
    "You will paint along with every lesson. Each one is short enough for a lunch break and ends with a small study, so by the last week you have a stack of real paintings instead of notes.",
    "We start with water and paper, not subjects: how much pigment a brush holds, when to wait and when to work wet. Skies, trees, water and light follow, and the final project is a landscape from a photo of your own.",
  ],
  skills: ["Flat and graded washes", "Wet-in-wet skies", "Lifting and soft edges", "Mixing greens that look alive", "Reflections in still water", "Composing from a photo"],
  modules: [
    {
      id: "m1",
      title: "Water, paper and pigment",
      lessons: [
        { title: "What you need, and what you can skip", minutes: 9, preview: true },
        { title: "Loading a brush: three amounts of water", minutes: 14, preview: true },
        { title: "Your first flat wash", minutes: 18 },
        { title: "Graded washes without stripes", minutes: 16 },
      ],
    },
    {
      id: "m2",
      title: "Skies",
      lessons: [
        { title: "Wet-in-wet: letting colour move", minutes: 21 },
        { title: "Soft clouds by lifting", minutes: 17 },
        { title: "A sunset in three passes", minutes: 24 },
      ],
    },
    {
      id: "m3",
      title: "Trees and fields",
      lessons: [
        { title: "Mixing six greens from three tubes", minutes: 19 },
        { title: "Distant trees in one stroke", minutes: 15 },
        { title: "Foreground texture with a dry brush", minutes: 22 },
        { title: "Study: a field at noon", minutes: 28 },
      ],
    },
    {
      id: "m4",
      title: "Water and reflections",
      lessons: [
        { title: "Still water is mostly sky", minutes: 16 },
        { title: "Reflections that break and ripple", minutes: 23 },
        { title: "Study: a lake at dusk", minutes: 31 },
      ],
    },
    {
      id: "m5",
      title: "Light and shadow",
      lessons: [
        { title: "Saving the whites", minutes: 13 },
        { title: "Shadows are colours too", minutes: 18 },
        { title: "Glazing for depth", minutes: 20 },
      ],
    },
    {
      id: "m6",
      title: "Your own landscape",
      lessons: [
        { title: "Choosing and simplifying a photo", minutes: 17 },
        { title: "Planning values in a thumbnail", minutes: 14 },
        { title: "Painting it, start to finish", minutes: 46 },
        { title: "Sharing it for feedback", minutes: 6 },
      ],
    },
  ],
  hours: 18,
  includes: ["21 video lessons you keep", "A printable supply list and colour charts", "Feedback on your final painting", "Certificate when you finish"],
  teacher: {
    name: "Linh Bergström",
    role: "Painter and illustrator",
    bio: "Linh paints outdoors most mornings and has taught evening classes for eleven years. She keeps her palette to eight colours and will talk you out of buying more.",
    facts: ["11 years teaching", "3 courses", "2,400 learners"],
  },
  ratingCounts: [9, 14, 41, 168, 380],
  aspects: [
    { label: "Clear explanations", score: 4.9 },
    { label: "Pace", score: 4.5 },
    { label: "Feedback quality", score: 4.7 },
    { label: "Value for money", score: 4.8 },
  ],
  reviews: [
    { id: "r1", name: "Tomasz Lewandowski", score: 5, when: "2 weeks ago", text: "I had tried watercolour twice and given up. The lesson on how much water a brush holds was the thing nobody had ever explained. My lake study is on the fridge." },
    { id: "r2", name: "Ngozi Eze", score: 5, when: "1 month ago", text: "Short lessons, and each one ends with something you actually paint. The feedback on my final piece was specific and kind." },
    { id: "r3", name: "Pablo Marín", score: 4, when: "1 month ago", text: "Great course. The skies module moved a little fast for me, but rewatching the sunset lesson twice did it." },
    { id: "r4", name: "Haruka Mori", score: 5, when: "2 months ago", text: "The green-mixing chart alone was worth it. I stopped buying tubes of sap green." },
    { id: "r5", name: "Ellis Grant", score: 3, when: "3 months ago", text: "Good teaching, but I wish there were more lessons on painting buildings. Landscapes only, as the title says." },
  ],
  faqs: [
    { q: "Do I need any experience?", a: "No. The first module assumes you have never held a watercolour brush." },
    { q: "What supplies do I need?", a: "Three tubes of paint, two brushes, a pad of cotton paper and a jar. The supply list has cheap and nicer options for each." },
    { q: "How does the cohort differ from self-paced?", a: "The lessons are the same. A cohort adds a weekly live critique and a group to share work with, and finishes on fixed dates." },
    { q: "What if it is not for me?", a: "Ask for a refund within 30 days and you get the full price back, no questions asked." },
  ],
  cohorts: [
    { id: "jan", starts: "2027-01-11", detail: "Mondays at 19:00 UTC+7", seatsLeft: 0 },
    { id: "feb", starts: "2027-02-08", detail: "Saturdays at 09:00 UTC+7", seatsLeft: 18 },
    { id: "mar", starts: "2027-03-15", detail: "Wednesdays at 20:00 UTC+7", seatsLeft: 25 },
  ],
};

export const PACE_MIN = 1;
export const PACE_MAX = 8;

/** "12 Jan 2027", in UTC so server and browser agree. */
export function dayLabel(iso: string): string {
  return dateText(new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }), new Date(`${iso}T00:00:00Z`));
}

/** Weeks to finish `hours` at `pace` hours a week, and the finish day counted from `from`. */
export function finishAt(hours: number, pace: number, from: string): { weeks: number; date: string } {
  const weeks = Math.max(1, Math.ceil(hours / Math.max(0.5, pace)));
  const d = new Date(`${from}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + weeks * 7);
  return { weeks, date: d.toISOString().slice(0, 10) };
}

/** "1h 05m" or "46m". */
export function duration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

export const lessonCount = (c: Course) => c.modules.reduce((n, m) => n + m.lessons.length, 0);
export const videoMinutes = (c: Course) => c.modules.reduce((n, m) => n + m.lessons.reduce((k, l) => k + l.minutes, 0), 0);

/** The average of the rating counts, to one decimal, and the total. */
export function ratingSummary(counts: readonly number[]): { average: number; total: number } {
  const total = counts.reduce((a, b) => a + b, 0);
  const sum = counts.reduce((a, b, i) => a + b * (i + 1), 0);
  return { average: total ? Math.round((sum / total) * 10) / 10 : 0, total };
}

export const money = (n: number, currency: string) => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
