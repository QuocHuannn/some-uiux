/** @registry part-of="product-reviews" */

export interface ReviewPhoto {
  src: string;
  /** What the photo shows. */
  alt: string;
  width?: number;
  height?: number;
}

export interface Review {
  id: string;
  author: string;
  avatar?: string;
  /** 1 to 5, whole stars. A half counts as the star above it in the bars and in the average. */
  score: number;
  title?: string;
  body: string;
  /** ISO day or instant. */
  date: string;
  /** Bought it here. */
  verified?: boolean;
  /** Which one they bought: "Sage, large". */
  variant?: string;
  photos?: readonly ReviewPhoto[];
  /** How many people found it helpful. */
  helpful?: number;
  /** The person looking is one of them: their button starts pressed, and pressing it takes that vote back. */
  voted?: boolean;
  /** An answer from the shop. */
  reply?: { from: string; date?: string; body: string };
}

/** What the form hands over. `photos` are the files as picked. */
export interface ReviewDraft {
  score: number;
  title: string;
  body: string;
  author: string;
  photos: File[];
}

export type ReviewSort = "helpful" | "newest" | "highest" | "lowest";

export interface ReviewFilter {
  /** Only this score. */
  score?: number | null;
  photos?: boolean;
}

/** Ratings per score, ones first. Scores off the scale are left out; half stars count for the star they round up to. */
export function countScores(reviews: readonly Pick<Review, "score">[]): number[] {
  const counts = [0, 0, 0, 0, 0];
  for (const r of reviews) {
    const s = Math.round(r.score);
    if (s >= 1 && s <= 5) counts[s - 1] = (counts[s - 1] ?? 0) + 1;
  }
  return counts;
}

/** The average of the counts, and its text to one decimal. */
export function averageOf(counts: readonly number[]): { total: number; average: number; text: string } {
  const total = counts.reduce((a, n) => a + n, 0);
  if (!total) return { total: 0, average: 0, text: "–" };
  const sum = counts.reduce((a, n, i) => a + n * (i + 1), 0);
  // Whole numbers until the last step, so 4.45 cannot turn into 4.4499999.
  const tenths = Math.floor((sum * 20 + total) / (total * 2));
  return { total, average: sum / total, text: (tenths / 10).toFixed(1) };
}

export const filterReviews = <T extends Pick<Review, "score" | "photos">>(reviews: readonly T[], { score, photos }: ReviewFilter): T[] => reviews.filter((r) => (!score || Math.round(r.score) === score) && (!photos || !!r.photos?.length));

/** A sorted copy. Ties go to the newer review, then keep the order they came in. */
export function sortReviews<T extends Pick<Review, "score" | "date" | "helpful">>(reviews: readonly T[], by: ReviewSort): T[] {
  const newer = (a: T, b: T) => Date.parse(b.date) - Date.parse(a.date) || 0;
  const first: Record<ReviewSort, (a: T, b: T) => number> = {
    helpful: (a, b) => (b.helpful ?? 0) - (a.helpful ?? 0),
    newest: () => 0,
    highest: (a, b) => b.score - a.score,
    lowest: (a, b) => a.score - b.score,
  };
  return [...reviews].sort((a, b) => first[by](a, b) || newer(a, b));
}
