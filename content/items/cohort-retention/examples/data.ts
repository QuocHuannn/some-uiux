import type { RetentionCohort } from "@/components/ui/some-uiux/cohort-retention/cohort-retention";

/** Nine weekly signup cohorts and the accents the examples try. */
export const STARTS = ["Oct 6", "Oct 13", "Oct 20", "Oct 27", "Nov 3", "Nov 10", "Nov 17", "Nov 24", "Dec 1"];
const SIZES = [1243, 1108, 1390, 1512, 1288, 1650, 1824, 1702, 1955];

/** Accents to try: a mid-lightness orange and teal, the theme default, and a deep blue. Cell text follows each one. */
export const ACCENTS = {
  default: { label: "Default", value: undefined },
  orange: { label: "Orange", value: "oklch(0.75 0.16 60)" },
  teal: { label: "Teal", value: "oklch(0.7 0.12 185)" },
  deep: { label: "Deep blue", value: "oklch(0.36 0.1 265)" },
} as const;

/** Retention that drops fast in the first weeks and flattens, a little better for later cohorts (the onboarding got better). */
export const COHORTS: RetentionCohort[] = STARTS.map((label, i) => {
  const weeks = STARTS.length - i;
  const lift = i * 0.012;
  return {
    label,
    size: SIZES[i]!,
    values: Array.from({ length: weeks }, (_, w) => {
      if (w === 0) return SIZES[i]!;
      const share = 0.22 + lift + 0.5 * Math.exp(-w / 1.6) + 0.02 * Math.sin(i * 1.7 + w);
      return Math.round(SIZES[i]! * Math.min(1, share));
    }),
  };
});
