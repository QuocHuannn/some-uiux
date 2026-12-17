import type { DictationPhrase } from "@/components/ui/some-uiux/dictation-button/dictation-button";

// Invented lines for the scripted source. Guesses are the wrong words a source shows before it settles.
export const COMPOSER_PHRASES: DictationPhrase[] = [
  { text: "Book a table for four at the harbour place on Saturday around seven and ask if they have a quiet corner", guesses: { 4: "for", 8: "harbor", 15: "of" } },
  { text: "Turn last week's site visit notes into a checklist for the electricians and flag anything that needs a permit", guesses: { 3: "site", 9: "check", 17: "permits" } },
];

export const FIELD_PHRASES: DictationPhrase[] = [{ text: "Leave it with the neighbour at number twelve if nobody answers, the side gate is unlocked until six", guesses: { 4: "neighbor", 7: "too" } }];
